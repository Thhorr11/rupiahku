import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChevronRight,
  Download,
} from "lucide-react";
import type { View } from "./client.ts";
import type { Item } from "./domain.ts";
type Props = { money: (n: number) => string; s: View; hidden: boolean };
export function Groups({ s: { byCat, expense }, money, hidden }: Props) {
  const groups = (
    <div className="panel">
      <header>
        <h3>Pengeluaran per kategori</h3>
      </header>
      {byCat.length ? (
        byCat.map((c) => (
          <div key={c.id} className="cat">
            <header>
              <span>{c.name}</span>
              <b>{money(c.value)}</b>
            </header>
            <progress hidden={hidden} value={c.value} max={expense} />
          </div>
        ))
      ) : (
        <p>Belum ada pengeluaran di periode ini.</p>
      )}
    </div>
  );
  return groups;
}
export function Summary({ s, money }: Props) {
  const { income, expense, total } = s;
  const types = { income: "Pemasukan", expense: "Pengeluaran" };
  const summary = (
    <div className="summary">
      <div className="balance">
        <span>
          <Wallet size={18} /> Saldo saat ini
        </span>
        <h2>{money(total)}</h2>
        <small>{s.wallets.length} wallet</small>
      </div>
      {(["income", "expense"] as const).map((k) => (
        <div key={k}>
          <span>
            {k === "income" ? (
              <ArrowDownLeft className="income" />
            ) : (
              <ArrowUpRight className="expense" />
            )}
            {types[k]}
          </span>
          <h2>{money(k === "income" ? income : expense)}</h2>
          <small>Periode laporan</small>
        </div>
      ))}
    </div>
  );
  return summary;
}
export function History({
  money,
  s,
  page,
  filtered,
  go,
  csv,
  openPlan,
  form,
  walletName,
  catName,
}: Props & {
  page: number;
  filtered: string;
  go: (i: number) => void;
  csv: () => void;
  openPlan: (i: number) => void;
  form: (name: string, t: Item) => void;
  walletName: (id: number) => string;
  catName: (id?: number) => string;
}) {
  const short = (day: string) =>
    new Date(day + "T12:00").toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });

  const results = page === 1 ? s.items : s.items.slice(0, 5);
  const history = (
    <div className="panel">
      <header>
        <h3>{page === 1 ? s.count + " transaksi" : "Transaksi terbaru"}</h3>
        {page === 0 ? (
          <button onClick={() => go(1)}>
            Lihat semua <ChevronRight size={15} />
          </button>
        ) : (
          <button onClick={csv}>
            <Download size={16} /> CSV
          </button>
        )}
      </header>
      {!results.length && (
        <p>
          {filtered
            ? "Tidak ada hasil untuk filter ini."
            : "Belum ada transaksi di periode ini."}
        </p>
      )}
      {results.map((t) => {
        const Icon =
          t.kind === "income"
            ? ArrowDownLeft
            : t.kind === "expense"
              ? ArrowUpRight
              : ArrowLeftRight;
        return (
          <button
            key={t.id}
            className="row"
            onClick={() =>
              t.source ? openPlan(t.source) : form("Detail transaksi", t)
            }
          >
            <span
              className={"icon " + (t.principal !== undefined ? "" : t.kind)}
            >
              <Icon />
            </span>
            <div className="grow">
              {t.description}
              <small>
                {short(t.date)} · {walletName(t.wallet)}{" "}
                {t.to
                  ? "→ " + walletName(t.to)
                  : t.principal !== undefined
                    ? "· Pembiayaan · Pokok " +
                      money(t.principal) +
                      " · Bunga " +
                      money(t.interest || 0) +
                      " · Biaya " +
                      money(t.fee || 0)
                    : "· " + catName(t.category)}
              </small>
            </div>
            <b className={t.principal !== undefined ? "" : t.kind}>
              {t.kind === "expense" ? "−" : t.kind === "income" ? "+" : ""}
              {money(t.amount)}
            </b>
            <ChevronRight size={15} />
          </button>
        );
      })}
    </div>
  );
  return history;
}
