import { useState, type FormEvent } from "react";
import { Modal, MoneyField } from "./fields.tsx";
import { api, Failure, type View } from "./client.ts";
import { commands } from "./domain.ts";
import type { Detail, Planning } from "./planning.ts";

export const actions = {
  "goal.reverse": "Batalkan belanja",
  "goal.create": "Buat tabungan",
  "goal.update": "Ubah target",
  "goal.archive": "Arsipkan",
  "goal.spend": "Gunakan dana",
  "reserve.allocate": "Sisihkan",
  "reserve.release": "Lepas dana",
  "obligation.create": "Catat pinjaman",
  "obligation.update": "Ubah rincian",
  "obligation.cancel": "Batalkan kewajiban",
  "payment.record": "Catat pembayaran",
  "payment.void": "Batalkan pembayaran",
};
type Action = keyof typeof actions;
export type Draft = {
  action: Action;
  p?: Detail;
  due?: number;
  transaction?: number;
  payment?: number;
  kind?: string;
};
type Review = { seq: number; id: number; preview: Planning };
type Props = {
  draft: Draft;
  s: View;
  hidden: boolean;
  money: (x: number) => string;
  close: () => void;
  done: (id: number) => void;
};
export function PlanForm({ draft, s, hidden, money, close, done }: Props) {
  const { action, p, due, payment, transaction } = draft,
    title = actions[action],
    goal = action.startsWith("goal."),
    create = action.endsWith("create"),
    edit = action.endsWith("update");
  const [proofSaved, keepProof] = useState("");
  const [mode, setMode] = useState("existing"),
    [busy, wait] = useState(false),
    [error, err] = useState(""),
    [review, show] = useState<Review>(),
    [key] = useState(crypto.randomUUID()),
    [manual, setManual] = useState(false),
    [custom, setCustom] = useState(false);
  const [periods, count] = useState(
      p?.dues.length || (draft.kind === "installment" ? 2 : 1),
    ),
    [direction, choose] = useState(draft.kind === "credit" ? "credit" : "debt");
  const [bill, select] = useState(due ?? p?.dues.find((x) => x.remaining)?.id);
  const [wallet, pick] = useState(s.primary);
  const b = p?.dues.find((x) => x.id === bill);
  const fund = s.planning.funds.find((x) => x.id === wallet);
  const fields = (name: string, label: string, value?: number) => (
    <label>
      {label}
      <MoneyField name={name} value={value} hidden={hidden} />
    </label>
  );
  const date = (name: string, label: string, value = s.today, max?: string) => (
    <label>
      {label}
      <input type="date" name={name} required defaultValue={value} max={max} />
    </label>
  );
  const parts = (prefix = "", line?: Detail["dues"][number]) => (
    <div className="split">
      {fields(prefix + "principal", "Pokok", line?.principal ?? 0)}
      {fields(prefix + "interest", "Bunga", line?.interest ?? 0)}
      {fields(prefix + "fee", "Biaya", line?.fee ?? 0)}
    </div>
  );
  const cash =
    mode === "cash" ||
    action.startsWith("reserve") ||
    action === "goal.spend" ||
    action === "payment.record";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    const n = (k: string) => Number(f[k]?.replaceAll(".", ""));
    const split = (prefix: string) => ({
      principal: n(prefix + "principal"),
      interest: n(prefix + "interest"),
      fee: n(prefix + "fee"),
    });
    const schedule = custom
      ? Array.from({ length: periods }, (_, i) => ({
          date: f[i + "date"],
          ...split(String(i)),
        }))
      : undefined;
    const raw = {
      action,
      ...(p ? { plan: p.id, expectedVersion: p.version } : {}),
      ...(cash ? { wallet } : {}),
      ...(f.amount ? { amount: n("amount") } : {}),
      ...(f.date ? { date: f.date } : {}),
      ...(create || edit
        ? {
            name: f.name,
            note: f.note,
            ...(goal ? { deadline: f.deadline || undefined } : { schedule }),
          }
        : {}),
      ...(action === "obligation.create"
        ? {
            mode,
            kind: direction,
            interest: n("interest"),
            fee: n("fee"),
            periods,
            first: f.first,
          }
        : {}),
      ...(action === "payment.record" ||
      (action.startsWith("reserve") && p?.kind !== "saving")
        ? { due: bill }
        : {}),
      ...(manual ? { parts: split("") } : {}),
      ...(payment ? { payment } : {}),
      ...(transaction ? { transaction } : {}),
      ...(f.reason ? { reason: f.reason } : {}),
      ...(f.category ? { category: n("category") } : {}),
    };
    const parsed = commands.safeParse(raw);
    if (!parsed.success) return err("Periksa isian, nominal dan tanggal.");
    const command = parsed.data;
    wait(true);
    err("");
    try {
      let proof = proofSaved;
      for (;;) {
        try {
          const response = await api<{ result: Review & { replay?: boolean } }>(
            "save?through=" + s.planning.through,
            { key, command, preview: !review, expectedSeq: review?.seq, proof },
          );
          if (review || response.result.replay) done(response.result.id);
          else show(response.result);
          break;
        } catch (x) {
          if (!(
            x instanceof Failure &&
            x.code === "NEGATIVE_BALANCE" &&
            x.details
          ))
            throw x;
          if (
            !confirm(
              x.message +
                " " +
                x.details.impact
                  .map(
                    (i) =>
                      i.name + " " + money(i.before) + " → " + money(i.after),
                  )
                  .join(", "),
            )
          )
            return;
          proof = x.details.token;
          keepProof(proof);
        }
      }
    } catch (x) {
      err(x instanceof Error ? x.message : "Cek riwayat lalu ulangi.");
      if (x instanceof Failure) show(undefined);
    } finally {
      wait(false);
    }
  }
  const next = review?.preview.plans.find((x) => x.id === review.id);
  return (
    <Modal
      title={title}
      close={() => {
        if (!busy) close();
      }}
    >
      <form className="panel dialog" onSubmit={submit}>
        <header>
          <h2>{title}</h2>
          <button type="button" disabled={busy} onClick={close}>
            Tutup
          </button>
        </header>
        {p && (
          <p>
            {p.name} · versi {p.version}
          </p>
        )}
        <div
          hidden={!!review}
          onChange={() => {
            show(undefined);
            keepProof("");
          }}
        >
          {(create || edit) && (
            <>
              {action === "obligation.create" && (
                <label>
                  Arah
                  <select
                    value={direction}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="debt">Saya berutang</option>
                    <option value="credit">Saya memberi pinjaman</option>
                  </select>
                </label>
              )}
              <label>
                {goal ? "Nama target" : "Nama atau alias pihak"}
                <input
                  name="name"
                  required
                  maxLength={80}
                  defaultValue={p?.name}
                />
              </label>
              {goal ? (
                <>
                  {fields("amount", "Target (Rp)", p?.amount)}
                  <label>
                    Tenggat (opsional)
                    <input
                      type="date"
                      name="deadline"
                      defaultValue={p?.deadline || ""}
                    />
                  </label>
                </>
              ) : (
                <>
                  {create && (
                    <>
                      <label>
                        Metode
                        <select
                          value={mode}
                          onChange={(e) => setMode(e.target.value)}
                        >
                          <option value="existing">
                            Saldo sudah mencakup transaksi ini
                          </option>
                          <option value="cash">
                            Catat perpindahan uang sekarang
                          </option>
                        </select>
                      </label>
                      {fields("amount", "Pokok awal (Rp)")}
                      {date("date", "Tanggal pencatatan", s.today, s.today)}
                      {date("first", "Jatuh tempo pertama")}
                      <label>
                        Jumlah periode
                        <input
                          type="number"
                          name="periods"
                          defaultValue={periods}
                          required
                          min="1"
                          max="120"
                          onChange={(e) =>
                            count(
                              Math.min(
                                120,
                                Math.max(0, Math.floor(+e.target.value)),
                              ),
                            )
                          }
                        />
                      </label>
                      {fields("interest", "Total bunga", 0)}
                      {direction === "debt" ? (
                        fields("fee", "Total biaya", 0)
                      ) : (
                        <input type="hidden" name="fee" value="0" />
                      )}
                    </>
                  )}
                  <label>
                    Jadwal
                    <select
                      value={+custom}
                      onChange={(e) => setCustom(!!+e.target.value)}
                    >
                      <option value="0">
                        {create ? "Bagi rata tiap bulan" : "Pertahankan"}
                      </option>
                      <option value="1">Jadwal khusus</option>
                    </select>
                  </label>
                  {custom &&
                    Array.from({ length: periods }, (_, i) => (
                      <section key={i}>
                        {date(
                          i + "date",
                          "Periode " + (i + 1),
                          p?.dues[i]?.date,
                        )}
                        {parts(String(i), p?.dues[i])}
                      </section>
                    ))}
                </>
              )}
              <label>
                Catatan (opsional)
                <input name="note" maxLength={300} defaultValue={p?.note} />
              </label>
            </>
          )}
          {b &&
            (action === "payment.record" || action.startsWith("reserve")) && (
              <label>
                Tagihan
                <select value={bill} onChange={(e) => select(+e.target.value)}>
                  {p?.dues
                    .filter((x) => x.remaining)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.n} · {x.date} · {money(x.remaining)}
                      </option>
                    ))}
                </select>
              </label>
            )}
          {cash && (
            <>
              <label>
                Wallet
                <select value={wallet} onChange={(e) => pick(+e.target.value)}>
                  {s.wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              <small>
                Tersedia {money(fund?.available ?? 0)} · Untuk tujuan ini{" "}
                {money(
                  (b ?? p)?.allocations.find((a) => a.wallet === wallet)
                    ?.amount ?? 0,
                )}
              </small>
            </>
          )}
          {cash && !create && (
            <div key={bill}>
              {fields(
                "amount",
                "Nominal (Rp)",
                action === "payment.record" ? b?.remaining : undefined,
              )}
            </div>
          )}
          {(action === "payment.record" || action === "goal.spend") &&
            date("date", "Tanggal", s.today, s.today)}
          {action === "payment.record" && (
            <>
              <label>
                Pembagian
                <select onChange={(e) => setManual(!!+e.target.value)}>
                  <option value="0">Biaya, bunga, lalu pokok</option>
                  <option value="1">Manual</option>
                </select>
              </label>
              {manual && parts()}
            </>
          )}
          {action === "goal.spend" && (
            <label>
              Kategori
              <select name="category">
                {s.categories.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(action === "payment.void" ||
            action === "goal.reverse" ||
            action === "obligation.cancel") && (
            <label>
              Alasan pembatalan
              <input name="reason" required maxLength={80} />
            </label>
          )}
        </div>
        {review && next && (
          <section className="review" role="status">
            <h3>
              {next.name} · {next.status}
            </h3>
            {review.preview.funds.map((w, i) => {
              const old = s.planning.funds[i];
              return (
                <p key={w.id}>
                  {w.name} · {money(old.balance)} → {money(w.balance)}
                  <small>
                    Terikat {money(old.locked)} → {money(w.locked)}
                  </small>
                </p>
              );
            })}
            <p>
              Tabungan {money(s.planning.savings)} →{" "}
              {money(review.preview.savings)} · Cadangan tagihan{" "}
              {money(s.planning.reserved)} → {money(review.preview.reserved)}
            </p>
            <p>
              Saldo bebas {money(s.planning.free)} →{" "}
              {money(review.preview.free)}
            </p>
            <b>
              Sisa {money(p?.remaining ?? 0)} →{" "}
              {money(next.closed ? 0 : next.remaining)}
            </b>
            {next.dues.map((x) => (
              <div key={x.id} className="row">
                <div>
                  #{x.n} · {x.date} · {x.status}
                  <small>
                    Sisa {money(x.remaining)} · Cadangan {money(x.reserved)}
                  </small>
                  <small>
                    Pokok {money(x.left.principal)} · Bunga{" "}
                    {money(x.left.interest)} · Biaya {money(x.left.fee)}
                  </small>
                  {x.records
                    .filter(
                      (y) => y.id === review.seq || y.cancel === review.seq,
                    )
                    .map((y) => (
                      <b key={y.id}>
                        {y.cancel ? "Dibatalkan" : "Pembayaran"}{" "}
                        {money(y.amount)} · Pokok {money(y.principal)} · Bunga{" "}
                        {money(y.interest)} · Biaya {money(y.fee)}
                      </b>
                    ))}
                </div>
              </div>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={() => show(undefined)}
            >
              Kembali ke isian
            </button>
          </section>
        )}
        {error && (
          <>
            <strong role="alert">{error}</strong>
            <button type="button" onClick={() => location.reload()}>
              Muat ulang
            </button>
          </>
        )}
        <button className="primary" disabled={busy}>
          {review ? "Konfirmasi" : "Tinjau"}
        </button>
      </form>
    </Modal>
  );
}
