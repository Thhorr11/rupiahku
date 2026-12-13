import { useState } from "react";
import { ChevronRight, Plus, CalendarDays } from "lucide-react";
import type { View } from "./client.ts";
import { PlanForm, actions, type Draft } from "./plan-form.tsx";
import type { Detail } from "./planning.ts";
type Props = {
  s: View;
  money: (v: number) => string;
  hidden: boolean;
  focus: number;
  open: (id: number) => void;
  tab: string;
  setTab: (t: string) => void;
};
const labels: Record<string, string> = {
  saving: "Tabungan",
  debt: "Utang",
  credit: "Piutang",
  installment: "Cicilan",
};
export function Overview({
  s,
  money,
  open,
  setTab,
  through,
}: {
  s: View;
  money: Props["money"];
  open: Props["open"];
  setTab: Props["setTab"];
  through: (x: string) => void;
}) {
  const a = s.planning;
  return (
    <div className="columns">
      <section className="panel free">
        <header>
          <h3>{a.free < 0 ? "Kekurangan" : "Saldo bebas"}</h3>
          <label>
            <input
              type="date"
              min={s.today}
              value={a.through}
              onChange={(e) => {
                if (e.target.validity.valid) through(e.target.value);
              }}
            />
          </label>
        </header>
        <h2>{money(a.free)}</h2>
        <small>
          Kas dikurangi seluruh dana terikat dan tagihan utang yang belum
          didanai hingga batas ini.
        </small>
        <button className="row" onClick={() => setTab("saving")}>
          Tabungan aktif<b>{money(a.savings)}</b>
        </button>
        <button className="row" onClick={() => setTab("debt")}>
          Cadangan tagihan<b>{money(a.reserved)}</b>
        </button>
        <button className="row" onClick={() => setTab("debt")}>
          Belum didanai<b>{money(a.unfunded)}</b>
        </button>
      </section>
      <section className="panel">
        <header>
          <h3>Jatuh tempo terdekat</h3>
          <CalendarDays />
        </header>
        <div className="pair">
          {(["debt", "credit"] as const).map((k) => (
            <button key={k} onClick={() => setTab(k)}>
              {k === "debt" ? "Harus dibayar" : "Akan diterima"}
              <b>{money(a[k])}</b>
            </button>
          ))}
        </div>
        {!a.upcoming.length && <p>Tidak ada tagihan terbuka.</p>}
        {a.upcoming.map((x) => (
          <button key={x.id} className="row" onClick={() => open(x.plan)}>
            <div className="grow">
              {x.name}
              <small className={x.overdue ? "danger" : ""}>
                {x.overdue ? "Terlambat · " : ""}
                {x.date} · {labels[x.kind]}
              </small>
            </div>
            {money(x.remaining)}
            <ChevronRight size={16} />
          </button>
        ))}
      </section>
    </div>
  );
}
export function Plans({
  s,
  money,
  hidden,
  focus,
  open,
  tab,
  setTab,
  refresh,
  transaction,
}: Props & {
  refresh: () => Promise<void>;
  transaction: (id: number) => void;
}) {
  const [draft, edit] = useState<Draft>(),
    [query, search] = useState(""),
    [status, filter] = useState(""),
    [until, limit] = useState("");
  const wallet = (id: number) => s.wallets.find((w) => w.id === id)?.name;
  const p = s.planning.plans.find((x) => x.id === focus);
  const list = s.planning.plans.filter(
    (x) =>
      (tab === "installment" ? x.dues.length > 1 : x.kind === tab) &&
      x.name.toLowerCase().includes(query.toLowerCase()) &&
      (!status ||
        (status === "Terlambat"
          ? x.overdue && !x.closed
          : x.status === status)) &&
      (!until || (x.next ?? x.deadline ?? "9999") <= until),
  );
  function summary(x: Detail) {
    return (
      <div className="grow">
        <small>
          {labels[x.kind]} · {x.status}
          {!x.closed && x.overdue ? " · Terlambat" : ""}
        </small>
        <h3>{x.name}</h3>
        {!hidden && (
          <progress max="100" value={x.progress} aria-label="Progres" />
        )}
        {!hidden && x.progress + "% · "}
        {x.kind === "saving"
          ? "Terkumpul " + money(x.reserved)
          : x.openCount + " tagihan terbuka"}{" "}
        · Sisa {money(x.closed ? 0 : x.remaining)}
        <small>
          {x.kind === "saving"
            ? x.deadline && "Target " + x.deadline
            : x.next && "Terdekat " + x.next}
        </small>
      </div>
    );
  }
  function button(action: Draft["action"], due?: number, payment?: number) {
    return (
      <button onClick={() => edit({ p, action, due, payment })}>
        {actions[action]}
      </button>
    );
  }
  function reserves(x: Detail | Detail["dues"][number]) {
    return (
      <>
        <small>
          Dicadangkan {money(x.reserved)}{" "}
          {x.allocations
            .filter((a) => a.amount)
            .map((a) => wallet(a.wallet) + " " + money(a.amount))
            .join(" · ")}
        </small>
        {!p?.closed && (
          <div className="actions">
            {button("reserve.allocate", "n" in x ? x.id : undefined)}
            {button("reserve.release", "n" in x ? x.id : undefined)}
          </div>
        )}
        {x.events.map((a) => (
          <small key={a.id}>
            #{a.id} · {wallet(a.wallet)} · {money(a.delta)}
          </small>
        ))}
      </>
    );
  }
  return (
    <>
      {!p ? (
        <>
          <div className="tabs">
            {Object.entries(labels).map(([id, name]) => (
              <button
                key={id}
                className={tab === id ? "active" : ""}
                onClick={() => {
                  setTab(id);
                  filter("");
                  search("");
                  limit("");
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <section className="panel">
            <header>
              <h3>{labels[tab]}</h3>
              <button
                className="primary"
                onClick={() =>
                  edit({
                    action:
                      tab === "saving" ? "goal.create" : "obligation.create",
                    kind: tab,
                  })
                }
              >
                <Plus size={16} />
                Tambah
              </button>
            </header>
            <div className="filters">
              <label>
                Nama
                <input
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label>
                Status
                <select value={status} onChange={(e) => filter(e.target.value)}>
                  <option value="">Semua</option>
                  {(tab === "saving"
                    ? ["Aktif", "Tercapai", "Diarsipkan"]
                    : [
                        "Belum dibayar",
                        "Sebagian",
                        "Lunas",
                        "Terlambat",
                        "Dibatalkan",
                      ]
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Tenggat hingga
                <input
                  type="date"
                  value={until}
                  onChange={(e) => limit(e.target.value)}
                />
              </label>
            </div>
            {!list.length && (
              <p>
                {query || status || until
                  ? "Tidak ada hasil untuk filter ini."
                  : "Belum ada rencana."}
              </p>
            )}
            {list.map((x) => (
              <button key={x.id} className="row" onClick={() => open(x.id)}>
                {summary(x)}
                <ChevronRight />
              </button>
            ))}
          </section>
        </>
      ) : (
        <>
          <button
            onClick={() => {
              open(0);
            }}
          >
            ← Semua {labels[tab]}
          </button>
          <section className="panel">
            {summary(p)}
            <p>
              Awal {money(p.amount)} · {p.date} · {p.note}
            </p>
            {p.kind === "saving" ? (
              <>
                {reserves(p)}
                {!p.closed && (
                  <div className="actions">
                    {button("goal.spend")}
                    {button("goal.update")}
                    {button("goal.archive")}
                  </div>
                )}
              </>
            ) : (
              <>
                <p>
                  Pokok tersisa {money(p.principalLeft)} · Hingga{" "}
                  {s.planning.through} {money(p.horizon)}
                </p>
                <small>
                  {p.wallet
                    ? "Kas melalui " + wallet(p.wallet)
                    : "Sudah termasuk dalam saldo awal"}{" "}
                  · Pembayaran terakhir{" "}
                  {p.last
                    ? p.last.date + " " + money(p.last.amount)
                    : "belum ada"}
                </small>
                {!p.closed && (
                  <div className="actions">
                    {!!p.remaining && button("payment.record")}
                    {button("obligation.update")}
                    {button("obligation.cancel")}
                  </div>
                )}
              </>
            )}
          </section>
          {!p.closed &&
            p.dues.map((b) => (
              <section className="panel" key={b.id}>
                <header>
                  <h3>
                    #{b.n} · {b.date}
                  </h3>
                  <b>
                    {b.status} {b.overdue && !p.closed && "· Terlambat"}
                  </b>
                </header>
                <p>
                  Sisa {money(b.remaining)} dari {money(b.amount)}
                </p>
                <small>
                  Pokok {money(b.left.principal)} · Bunga{" "}
                  {money(b.left.interest)} · Biaya {money(b.left.fee)}
                </small>
                {p.kind === "debt" && reserves(b)}
                {b.records.map((x) => (
                  <div className="row" key={x.id}>
                    <div>
                      {x.date} · {wallet(x.wallet)} · {money(x.amount)}
                      <small>
                        Pokok {money(x.principal)} · Bunga {money(x.interest)} ·
                        Biaya {money(x.fee)}
                      </small>
                    </div>
                    {x.cancel
                      ? "Dibatalkan · " + x.reason
                      : button("payment.void", b.id, x.id)}
                  </div>
                ))}
              </section>
            ))}
          <section className="panel">
            <h3>Riwayat</h3>
            {p.history.map((x) => (
              <div key={x.seq} className="row">
                <div>
                  #{x.seq} · {actions[x.action as keyof typeof actions]}{" "}
                  {x.reason}
                  <small>{x.created} UTC</small>
                </div>
                {x.action === "goal.spend" && !p.closed && !x.reversed && (
                  <button
                    onClick={() =>
                      edit({ action: "goal.reverse", p, transaction: x.seq })
                    }
                  >
                    Batalkan belanja
                  </button>
                )}
                {x.tx && (
                  <button onClick={() => transaction(x.tx!)}>
                    Transaksi #{x.tx}
                  </button>
                )}
              </div>
            ))}
          </section>
        </>
      )}
      {draft && (
        <PlanForm
          {...{ s, draft, hidden, money }}
          close={() => edit(undefined)}
          done={async (id) => {
            edit(undefined);
            await refresh();
            open(id);
          }}
        />
      )}
    </>
  );
}
