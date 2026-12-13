import type { DatabaseSync } from "node:sqlite";
import {
  type PlanCommand,
  type Parts,
  type Wallet,
  type Item,
  check,
  components,
  generate,
  monthDate,
  splitPayment,
  sum,
  today,
  validateSchedule,
  value,
} from "./domain.ts";

type Plan = {
  id: number;
  kind: "saving" | "debt" | "credit";
  name: string;
  note: string;
  amount: number;
  date: string;
  deadline: string | null;
  wallet: number | null;
  version: number;
  closed: number;
};
type Due = Parts & { id: number; n: number; date: string; plan: number };
type Payment = Parts & {
  id: number;
  date: string;
  due: number;
  wallet: number;
  used: number;
  cancel: number | null;
  reason: string | null;
};
type Reserve = {
  id: number;
  wallet: number;
  goal: number | null;
  due: number | null;
  delta: number;
};
type Event = {
  reversed: number;
  seq: number;
  plan: number;
  created: string;
  action: string;
  reason: string | null;
  tx: number | null;
};

export function planning(
  db: DatabaseSync,
  wallets: Wallet[],
  through = monthDate(today(), 0, true),
  day = today(),
) {
  const rows = db
    .prepare("SELECT * FROM plan ORDER BY id DESC")
    .all() as Plan[];
  const bills = db.prepare("SELECT * FROM due ORDER BY date,n").all() as Due[];
  const payments = db
    .prepare("SELECT * FROM payment ORDER BY date DESC,id DESC")
    .all() as Payment[];
  const events = db.prepare("SELECT * FROM reserve_event").all() as Reserve[];
  const history = db
    .prepare(
      `SELECT EXISTS(SELECT 1 FROM revision t WHERE t.id=v.id AND t.payload IS NULL) reversed,r.seq,r.plan,a.created,json_extract(command,'$.action') action,json_extract(command,'$.reason') reason,v.id tx FROM receipt r JOIN audit a USING(seq) LEFT JOIN revision v USING(seq) WHERE r.plan IS NOT NULL ORDER BY r.seq DESC`,
    )
    .all() as Event[];
  return project(
    { rows, bills, payments, events, history },
    wallets,
    through,
    day,
  );
}

export function project(
  {
    rows,
    bills,
    payments,
    events,
    history,
  }: {
    rows: Plan[];
    bills: Due[];
    payments: Payment[];
    events: Reserve[];
    history: Event[];
  },
  wallets: Wallet[],
  through: string,
  day: string,
) {
  function held(list: Reserve[]) {
    const allocations = wallets.map((w) => ({
      wallet: w.id,
      amount: sum(list.filter((x) => x.wallet === w.id).map((x) => x.delta)),
    }));
    check(
      allocations.every((a) => a.amount >= 0),
      "Dana wallet tidak cukup.",
      "INSUFFICIENT_UNRESERVED_FUNDS",
    );
    return {
      allocations,
      reserved: sum(allocations.map((a) => a.amount)),
      events: list,
    };
  }
  const plans = rows.map((p) => {
    const dues = bills
      .filter((b) => b.plan === p.id)
      .map((b) => {
        const records = payments
          .filter((x) => x.due === b.id)
          .map((x) => ({ ...x, amount: value(x) }));
        const left = {
          principal: b.principal,
          interest: b.interest,
          fee: b.fee,
        };
        for (const x of records)
          if (!x.cancel) for (const k of components) left[k] -= x[k];
        const remaining = value(left),
          fund = held(events.filter((x) => x.due === b.id));
        check(
          fund.reserved <= remaining,
          "Lepas kelebihan cadangan di wallet lain dahulu.",
          "INSUFFICIENT_UNRESERVED_FUNDS",
        );
        return {
          ...b,
          ...fund,
          left,
          records,
          amount: value(b),
          remaining,
          overdue: !!remaining && b.date < day,
          status: !remaining
            ? "Lunas"
            : remaining === value(b)
              ? "Belum dibayar"
              : "Sebagian",
        };
      });
    const fund = held(events.filter((x) => x.goal === p.id)),
      saving = p.kind === "saving";
    check(fund.reserved <= p.amount, "Target di bawah alokasi aktif.");
    const total = saving ? p.amount : sum(dues.map((x) => x.amount));
    const remaining = saving
      ? total - fund.reserved
      : sum(dues.map((x) => x.remaining));
    const open = dues.filter((x) => x.remaining);
    const progress =
      Number((BigInt(total - remaining) * 10000n) / BigInt(total)) / 100;
    return {
      ...p,
      ...fund,
      total,
      remaining,
      progress,
      dues,
      openCount: open.length,
      next: open[0]?.date,
      overdue: open.some((b) => b.overdue),
      principalLeft: sum(dues.map((x) => x.left.principal)),
      horizon: sum(
        open
          .filter((x) => x.date <= through || x.overdue)
          .map((x) => x.remaining),
      ),
      last: dues
        .flatMap((x) => x.records)
        .filter((x) => !x.cancel)
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)[0],
      history: history.filter((x) => x.plan === p.id),
      status: p.closed
        ? saving
          ? "Diarsipkan"
          : "Dibatalkan"
        : saving
          ? remaining
            ? "Aktif"
            : "Tercapai"
          : !remaining
            ? "Lunas"
            : remaining === total
              ? "Belum dibayar"
              : "Sebagian",
    };
  });
  const active = plans.filter((p) => !p.closed);
  const upcoming = active
    .flatMap((p) =>
      p.dues
        .filter((b) => b.remaining)
        .map((b) => ({
          id: b.id,
          plan: p.id,
          name: p.name,
          kind: p.kind,
          date: b.date,
          remaining: b.remaining,
          overdue: b.overdue,
          reserved: b.reserved,
        })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const debts = upcoming.filter((b) => b.kind === "debt");
  const savings = sum(active.map((p) => p.reserved)),
    reserved = sum(debts.map((b) => b.reserved)),
    unfunded = sum(
      debts
        .filter((b) => b.date <= through || b.overdue)
        .map((b) => b.remaining - b.reserved),
    );
  const cash = sum(wallets.map((w) => w.balance));
  const funds = wallets.map((w) => {
    const locked = sum(
      events.filter((x) => x.wallet === w.id).map((x) => x.delta),
    );
    check(
      !locked || locked <= w.balance,
      "Lepas atau pindahkan cadangan wallet dahulu.",
      "INSUFFICIENT_UNRESERVED_FUNDS",
    );
    return { ...w, locked, available: w.balance - locked };
  });
  return {
    plans,
    through,
    cash,
    funds,
    savings,
    reserved,
    unfunded,
    free: sum([cash, -savings, -reserved, -unfunded]),
    debt: sum(debts.map((b) => b.remaining)),
    credit: sum(
      upcoming.filter((b) => b.kind === "credit").map((b) => b.remaining),
    ),
    upcoming: upcoming.slice(0, 3),
  };
}
export type Planning = ReturnType<typeof planning>;
export type Detail = Planning["plans"][number];

export function applyPlan(
  db: DatabaseSync,
  d: PlanCommand,
  seq: number,
  s: Planning,
) {
  const changes: Statement[] = [];
  const id = planChanges(
    changes,
    db.prepare("select id from category").all() as { id: number }[],
    d,
    seq,
    s,
  );
  for (const { sql, args } of changes) db.prepare(sql).run(...args);
  return id;
}
export type Statement = { sql: string; args: (string | number | null)[] };
export function planChanges(
  changes: Statement[],
  categories: { id: number }[],
  d: PlanCommand,
  seq: number,
  s: Planning,
) {
  const day = today();
  function emit(sql: string, ...args: Statement["args"]) {
    changes.push({ sql, args });
  }
  function cash(
    source: number,
    wallet: number,
    date: string,
    amount: number,
    incoming: boolean,
    description: string,
    parts?: Parts,
    category = 1,
  ) {
    check(
      date <= day && s.funds.some((w) => w.id === wallet),
      "Periksa tanggal atau wallet.",
    );
    const item: Item = {
      id: seq,
      version: 1,
      source,
      wallet,
      date,
      amount,
      kind: incoming ? "income" : "expense",
      description,
      category,
      ...parts,
    };
    emit(
      "INSERT INTO revision VALUES(?,1,?,?)",
      seq,
      seq,
      JSON.stringify(item),
    );
    emit(
      "INSERT INTO entry VALUES(?,1,?,?)",
      seq,
      wallet,
      incoming ? amount : -amount,
    );
  }
  function reverse(id: number) {
    emit("INSERT INTO revision VALUES(?,2,?,NULL)", id, seq);
  }
  if (d.action === "goal.create" || d.action === "obligation.create") {
    const goal = d.action === "goal.create";
    emit(
      "INSERT INTO plan(id,kind,name,amount,date,deadline,note,wallet,version) VALUES(?,?,?,?,?,?,?,?,1)",
      seq,
      goal ? "saving" : d.kind,
      d.name,
      d.amount,
      goal ? day : d.date,
      goal ? (d.deadline ?? null) : null,
      d.note,
      goal ? null : (d.wallet ?? null),
    );
    if (!goal) {
      check(
        d.date <= day && (d.mode === "cash" ? !!d.wallet : !d.wallet),
        "Periksa metode, wallet dan tanggal.",
      );
      generate(d).forEach((x, i) =>
        emit(
          "INSERT INTO due(plan,n,date,principal,interest,fee) VALUES(?,?,?,?,?,?)",
          seq,
          i + 1,
          x.date,
          x.principal,
          x.interest,
          x.fee,
        ),
      );
      if (d.wallet)
        cash(seq, d.wallet, d.date, d.amount, d.kind === "debt", d.name, {
          principal: d.amount,
          interest: 0,
          fee: 0,
        });
    }
    return seq;
  }
  const p = s.plans.find((x) => x.id === d.plan);
  check(
    p && !p.closed && p.version === d.expectedVersion,
    "Rencana berubah. Muat ulang.",
    "VERSION_CONFLICT",
  );
  const goal = p.kind === "saving";
  const due = "due" in d ? p.dues.find((x) => x.id === d.due) : undefined;
  const parent = d.plan;
  function reserve(
    wallet: number,
    delta: number,
    bill?: number,
    reversal?: number,
  ) {
    check(
      s.funds.some((x) => x.id === wallet),
      "Wallet tidak ditemukan.",
    );
    emit(
      "INSERT INTO reserve_event VALUES(?,?,?,?,?,?)",
      seq,
      wallet,
      bill ? null : parent,
      bill ?? null,
      delta,
      reversal ?? null,
    );
  }
  switch (d.action) {
    case "goal.update":
      check(goal, "Pilih tabungan.");
      emit(
        "UPDATE plan SET name=?,amount=?,deadline=?,note=? WHERE id=?",
        d.name,
        d.amount,
        d.deadline ?? null,
        d.note,
        p.id,
      );
      break;
    case "goal.archive":
      check(goal && !p.reserved, "Lepas seluruh alokasi dahulu.");
      emit("UPDATE plan SET closed=1 WHERE id=?", p.id);
      break;
    case "reserve.allocate":
    case "reserve.release":
      check(
        goal ? !d.due : p.kind === "debt" && due,
        "Pilih tabungan atau tagihan utang.",
      );
      reserve(
        d.wallet,
        d.action === "reserve.allocate" ? d.amount : -d.amount,
        d.due,
      );
      break;
    case "goal.reverse": {
      const event = p.events.find((x) => x.id === d.transaction);
      check(
        goal &&
          event &&
          p.history.some(
            (x) =>
              x.seq === d.transaction &&
              x.action === "goal.spend" &&
              !x.reversed,
          ),
        "Belanja sudah dibatalkan atau tidak terkait.",
        "VERSION_CONFLICT",
      );
      check(
        p.reserved - event.delta <= p.amount,
        "Lepaskan kelebihan alokasi dahulu.",
        "VERSION_CONFLICT",
      );
      reverse(event.id);
      reserve(event.wallet, -event.delta, undefined, event.id);
      break;
    }
    case "goal.spend":
      check(
        goal && categories.some((c) => c.id === d.category),
        "Periksa tabungan dan kategori.",
      );
      reserve(d.wallet, -d.amount);
      cash(
        p.id,
        d.wallet,
        d.date,
        d.amount,
        false,
        p.name,
        undefined,
        d.category,
      );
      break;
    case "obligation.update":
      check(!goal, "Pilih kewajiban.");
      if (d.schedule) {
        const rows = d.schedule;
        check(rows.length === p.dues.length, "Jumlah periode harus tetap.");
        validateSchedule(
          rows,
          {
            principal: p.amount,
            interest: sum(p.dues.map((x) => x.interest)),
            fee: sum(p.dues.map((x) => x.fee)),
          },
          p.date,
        );
        p.dues.forEach((x, i) => {
          const y = rows[i];
          check(
            !x.records.some((r) => !r.cancel) ||
              (y.date === x.date && components.every((k) => x[k] === y[k])),
            "Tagihan terbayar terkunci.",
            "VERSION_CONFLICT",
          );
          emit(
            "UPDATE due SET date=?,principal=?,interest=?,fee=? WHERE id=?",
            y.date,
            y.principal,
            y.interest,
            y.fee,
            x.id,
          );
        });
      }
      emit("UPDATE plan SET name=?,note=? WHERE id=?", d.name, d.note, p.id);
      break;
    case "obligation.cancel":
      check(
        !goal &&
          !p.dues.some((x) => x.reserved || x.records.some((r) => !r.cancel)),
        "Batalkan pembayaran dan lepaskan cadangan terlebih dahulu.",
        "VERSION_CONFLICT",
      );
      if (p.wallet) reverse(p.id);
      emit("UPDATE plan SET closed=1 WHERE id=?", p.id);
      break;
    case "payment.record": {
      check(due && d.date >= p.date, "Periksa tagihan dan tanggal pencatatan.");
      const parts = splitPayment(d.amount, due.left, d.parts);
      const used = Math.min(
        d.amount,
        due.allocations.find((a) => a.wallet === d.wallet)?.amount ?? 0,
      );
      if (used) reserve(d.wallet, -used, due.id);
      cash(
        p.id,
        d.wallet,
        d.date,
        d.amount,
        p.kind === "credit",
        p.name,
        parts,
      );
      emit(
        "INSERT INTO payment(id,due,wallet,date,principal,interest,fee,used) VALUES(?,?,?,?,?,?,?,?)",
        seq,
        due.id,
        d.wallet,
        d.date,
        parts.principal,
        parts.interest,
        parts.fee,
        used,
      );
      break;
    }
    case "payment.void": {
      const x = p.dues
        .flatMap((b) => b.records)
        .find((r) => r.id === d.payment);
      check(x && !x.cancel, "Pembayaran tidak aktif.", "VERSION_CONFLICT");
      reverse(x.id);
      if (p.kind === "credit") {
        const w = s.funds.find((w) => w.id === x.wallet);
        check(
          w && (!w.locked || w.available >= x.amount),
          "Lepas cadangan wallet penerima dahulu.",
          "VERSION_CONFLICT",
        );
      }
      if (x.used) reserve(x.wallet, x.used, x.due, x.id);
      emit(
        "UPDATE payment SET cancel=?,reason=? WHERE id=?",
        seq,
        d.reason,
        x.id,
      );
      break;
    }
  }
  emit("UPDATE plan SET version=version+1 WHERE id=?", p.id);
  return p.id;
}
