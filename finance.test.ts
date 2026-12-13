import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ledger, today, monthDate, parse } from "./ledger.ts";
import { planning } from "./planning.ts";
import { report } from "./report.ts";
import { fingerprint } from "./migration.ts";
const day = today(),
  past = "2020-01-01";
function fixture(opening = 1000000) {
  const l = ledger(":memory:");
  const write = (d: object, key: string = randomUUID()) => l.write(d, key);
  write({ action: "wallet", name: "A", opening });
  const read = (through?: string) => planning(l.db, l.state().wallets, through);
  const detail = () => read().plans[0];
  const ref = () => ({ plan: detail().id, expectedVersion: detail().version });
  const goal = () =>
    write({ action: "goal.create", name: "Uji", amount: 600000 });
  const bill = (amount: number, config = {}) =>
    write({
      action: "obligation.create",
      kind: "debt",
      name: "Uji",
      date: past,
      mode: "existing",
      first: past,
      periods: 1,
      interest: 0,
      fee: 0,
      amount,
      ...config,
    });
  const due = () => detail().dues[0].id;
  const act = (action: string, data = {}) =>
    write({ ...ref(), action, ...data });
  const allocate = (amount: number) =>
    act("reserve.allocate", { amount, wallet: 1, due: detail().dues[0]?.id });
  const payment = (amount: number) => ({
    ...ref(),
    action: "payment.record",
    wallet: 1,
    date: day,
    due: due(),
    amount,
  });
  const pay = (amount: number) => write(payment(amount));
  const flow = () => report(l.state(), { page: 0 });
  return {
    l,
    read,
    write,
    goal,
    detail,
    ref,
    act,
    bill,
    due,
    allocate,
    payment,
    pay,
    flow,
  };
}
test("T08 T09 alokasi, pelepasan dan belanja", () => {
  const x = fixture();
  x.goal();
  x.allocate(300000);
  assert.equal(x.detail().progress, 50);
  assert.equal(x.read().free, 700000);
  assert.equal(x.read().cash, 1000000);
  x.act("reserve.release", { amount: 100000, wallet: 1 });
  assert.equal(x.read().free, 800000);
  assert.throws(() => x.act("goal.archive"));
  assert.throws(() => x.act("goal.update", { name: "Uji", amount: 1 }));
  assert.throws(() =>
    x.write({ ...parse("uji 900k", x.l.state()), confirm: true }),
  );
  x.act("goal.spend", { amount: 50000, wallet: 1, date: day, category: 1 });
  assert.deepEqual(
    [x.read().cash, x.read().savings, x.read().free, x.flow().expense],
    [950000, 150000, 800000, 50000],
  );
  x.allocate(450000);
  assert.equal(x.detail().status, "Tercapai");
  x.act("reserve.release", { amount: 600000, wallet: 1 });
  assert.equal(x.detail().status, "Aktif");
  x.act("goal.archive");
  assert.equal(x.detail().status, "Diarsipkan");
});
test("T10 T16 kas, cadangan dan pembatalan", () => {
  const x = fixture();
  x.goal();
  x.allocate(200000);
  x.bill(300000, { kind: "credit" });
  x.bill(150000);
  x.allocate(100000);
  assert.deepEqual(
    [x.read().unfunded, x.read().free, x.read().credit],
    [50000, 650000, 300000],
  );
  const t = x.pay(150000);
  assert.deepEqual(
    [x.read().cash, x.read().reserved, x.read().free],
    [850000, 0, 650000],
  );
  assert.throws(() => x.write({ action: "void", id: t.seq, version: 1 }), {
    code: "VERSION_CONFLICT",
  });
  assert.throws(
    () =>
      x.write({
        ...parse("uji 10", x.l.state()),
        action: "edit",
        id: t.seq,
        version: 1,
      }),
    { code: "VERSION_CONFLICT" },
  );
  const cmd = {
    action: "payment.void",
    ...x.ref(),
    payment: t.seq,
    reason: "Uji",
  };
  x.write(cmd, "void");
  x.write(cmd, "void");
  assert.deepEqual(
    [x.read().cash, x.read().reserved, x.read().free],
    [1000000, 100000, 650000],
  );
  assert.equal(x.detail().dues[0].records[0].reason, "Uji");
  assert.equal(x.flow().outflow, 0);
});
test("T11 lama dan baru", () => {
  for (const cash of [false, true]) {
    const x = fixture(500000);
    x.bill(300000, cash ? { mode: "cash", wallet: 1 } : {});
    assert.equal(x.read().cash, cash ? 800000 : 500000);
    assert.equal(x.flow().income, 0);
    x.act("obligation.cancel", { reason: "Uji" });
    assert.equal(x.read().cash, 500000);
  }
});
test("T12 piutang", () => {
  const x = fixture(500000);
  x.bill(200000, { kind: "credit", mode: "cash", wallet: 1, interest: 5000 });
  x.pay(85000);
  assert.deepEqual(
    [x.read().cash, x.detail().principalLeft, x.flow().income, x.flow().net],
    [385000, 120000, 5000, -115000],
  );
  assert.throws(() => x.pay(120001), { code: "OVERPAYMENT" });
});
test("T13 jadwal, koreksi bagian terbuka", () => {
  const x = fixture();
  x.bill(100000, { periods: 3, first: "2027-01-31" });
  assert.deepEqual(
    x.detail().dues.map((d) => [d.date, d.amount]),
    [
      ["2027-01-31", 33333],
      ["2027-02-28", 33333],
      ["2027-03-31", 33334],
    ],
  );
  x.pay(1000);
  const schedule = x
    .detail()
    .dues.map(({ principal, interest, fee, date }) => ({
      principal,
      interest,
      fee,
      date,
    }));
  schedule[1].date = "2027-02-27";
  x.act("obligation.update", { name: "Uji", schedule });
  schedule[0].date = "2027-01-30";
  assert.throws(() => x.act("obligation.update", { name: "Uji", schedule }));
});
test("T14 T15 cicilan", () => {
  for (const full of [true, false]) {
    const x = fixture();
    x.bill(520000, { periods: 4, interest: 24000 });
    x.pay(full ? 136000 : 36000);
    const p = x.detail();
    assert.equal(x.flow().expense, 6000);
    if (full)
      assert.deepEqual(
        [p.openCount, p.remaining, p.principalLeft, x.read().cash],
        [3, 408000, 390000, 864000],
      );
    else {
      const b = p.dues[0];
      assert.deepEqual(
        [b.left.interest, b.remaining, b.status, b.overdue, x.read().cash],
        [0, 100000, "Sebagian", true, 964000],
      );
    }
  }
});
test("T17 konflik, rollback dan batas lintas wallet", () => {
  const x = fixture();
  x.bill(150000);
  x.allocate(50000);
  const cmd = x.payment(150000);
  x.write(cmd);
  assert.throws(() => x.write(cmd), { code: "VERSION_CONFLICT" });
  const y = fixture();
  y.write({ action: "wallet", name: "B", opening: 90000 });
  y.bill(150000);
  y.allocate(50000);
  y.act("reserve.allocate", { due: y.due(), wallet: 2, amount: 20000 });
  assert.throws(() => y.pay(150000), { code: "INSUFFICIENT_UNRESERVED_FUNDS" });
  y.l.db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON receipt BEGIN SELECT RAISE(ABORT,'fail'); END",
  );
  const before = fingerprint(y.l.db);
  assert.throws(() => y.pay(100000), /fail/);
  assert.equal(fingerprint(y.l.db), before);
});
test("T19 horizon", () => {
  const x = fixture(500000);
  x.bill(70000);
  const next = monthDate(day, 1, true);
  x.bill(100000, { first: next });
  x.allocate(40000);
  assert.deepEqual([x.read().free, x.read(next).free], [390000, 330000]);
});
test("T20 transfer dan koreksi", () => {
  const x = fixture(500000);
  x.write({ action: "wallet", name: "B", opening: 100000 });
  const d = parse("uji 10k", x.l.state());
  x.write({ ...d, kind: "transfer", to: 2, amount: 50000 });
  const id = x.write(d).seq;
  x.write({ ...d, action: "edit", version: 1, id, amount: 12000 });
  x.write({ action: "void", version: 2, id });
  assert.deepEqual(
    x.l.state().wallets.map((w) => w.balance),
    [450000, 150000],
  );
  assert.deepEqual(
    [x.flow().income, x.flow().expense, x.flow().total],
    [0, 0, 600000],
  );
});

test("Pembalikan belanja dan jadwal khusus", () => {
  const x = fixture();
  x.goal();
  x.allocate(100000);
  const transaction = x.act("goal.spend", {
    amount: 40000,
    date: day,
    wallet: 1,
    category: 1,
  }).seq;
  x.act("goal.reverse", { transaction, reason: "Uji" });
  assert.equal(x.read().savings, 100000);
  assert.equal(x.flow().expense, 0);
  assert.throws(() => x.act("goal.reverse", { transaction, reason: "Uji" }));
  const rows = [
    { date: past, principal: 400, interest: 10, fee: 0 },
    { date: day, principal: 600, interest: 0, fee: 10 },
  ];
  x.bill(1000, { periods: 2, schedule: rows, interest: 10, fee: 10 });
  assert.equal(x.detail().dues[1].amount, 610);
  assert.throws(() =>
    x.bill(1001, { periods: 2, schedule: rows, interest: 10, fee: 10 }),
  );
  assert.throws(() => x.bill(1000, { kind: "credit", fee: 1 }));
  assert.throws(() =>
    x.write({ ...x.payment(1), parts: { principal: 1, interest: 1, fee: 0 } }),
  );
});
test("Validasi nilai, batas versi dan dependensi piutang", () => {
  const x = fixture();
  for (const amount of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => x.bill(amount));
  assert.throws(() => x.bill(500, { date: "2025-02-29" }));
  assert.throws(() => x.bill(500, { date: "9999-01-01" }));
  x.bill(100000, { kind: "credit" });
  const payment = x.pay(100000).seq;
  const cmd = { action: "payment.void", ...x.ref(), payment, reason: "Uji" };
  x.goal();
  x.allocate(600000);
  x.write({ ...parse("uji 500k", x.l.state()) });
  assert.throws(() => x.write(cmd), { code: "VERSION_CONFLICT" });
});
