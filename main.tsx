import { Groups, Summary, History } from "./panels.tsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Wallet,
  ArrowLeftRight,
  Plus,
  LayoutDashboard,
  Tag,
  ChartColumn,
  LogOut,
  Eye,
  EyeOff,
  ChevronRight,
  ListFilter,
  Landmark,
  Check,
  BookOpen,
} from "lucide-react";
import type { Item } from "./ledger.ts";
import "./style.css";
const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
const types = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Transfer",
};
const pages = [
  "Beranda",
  "Transaksi",
  "Wallet",
  "Kategori",
  "Analitik",
  "Rencana",
  "Lainnya",
];
const icons = [
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Tag,
  ChartColumn,
  BookOpen,
  ListFilter,
];
const short = (day: string) =>
  new Date(day + "T12:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
import { Brand, Login } from "./login.tsx";
import { api, Failure, type View } from "./client.ts";
import { today, type Command } from "./domain.ts";
import { TransactionForm } from "./transaction-form.tsx";
import { Plans, Overview } from "./plans.tsx";
function Dashboard({ initial }: { initial: View }) {
  const [hidden, hide] = useState(localStorage.hiddenMoney === "1"),
    money = (n: number) => (hidden ? "••••" : rupiah(n));
  const [offset, paginate] = useState(0),
    [stale, mark] = useState(false),
    [updated, stamp] = useState(new Date()),
    [loading, load] = useState(false);
  const latest = React.useRef(0);

  const [s, set] = useState(initial),
    [page, go] = useState(0),
    [month, period] = useState(initial.today.slice(0, 7)),
    [q, query] = useState(""),
    [wallet, wf] = useState(""),
    [category, cf] = useState(""),
    [kind, kf] = useState("");
  const [modal, open] = useState(""),
    [item, select] = useState<Item>(),
    [rule, setRule] = useState(0),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [key, newKey] = useState(crypto.randomUUID());
  const [focus, detail] = useState(0),
    [tab, change] = useState("saving"),
    [through, horizon] = useState(""),
    [notice, tell] = useState("");
  function openPlan(id: number) {
    const p = s.planning.plans.find((x) => x.id === id);
    if (p && page !== 5) change(p.kind);
    detail(id);
    go(5);
    window.scrollTo(0, 0);
  }
  function showTab(t: string) {
    change(t);
    openPlan(0);
  }
  async function transaction(id: number) {
    try {
      const { item: t, voided } = await api<{ item: Item; voided: boolean }>(
        "transaction/" + id,
      );
      alert(
        "#" +
          id +
          " · " +
          (voided ? "Dibatalkan" : "Aktif") +
          " · " +
          t.description +
          " · " +
          t.date +
          " · " +
          walletName(t.wallet) +
          " · " +
          money(t.amount),
      );
    } catch {
      err("Gagal memuat transaksi.");
    }
  }
  const params = new URLSearchParams({
    month,
    ...(through ? { through } : {}),
    ...(page === 1 ? { wallet, category, kind, q, page: String(offset) } : {}),
  }).toString();

  const { days } = s;
  const walletName = (id: number) =>
    s.wallets.find((w) => w.id === id)?.name || "";
  const catName = (id?: number) =>
    s.categories.find((c) => c.id === id)?.name || "Transfer";
  function form(name: string, t?: Item) {
    open(name);
    err("");
    select(t);

    newKey(crypto.randomUUID());
  }
  async function save(command: Command, k = key) {
    if (busy) return;
    wait(true);
    err("");
    try {
      let proof = "";
      for (;;) {
        try {
          await api("save?" + params, { key: k, command, proof });
          break;
        } catch (e) {
          if (!(
            e instanceof Failure &&
            e.code === "NEGATIVE_BALANCE" &&
            e.details
          ))
            throw e;
          if (
            !confirm(
              e.message +
                " " +
                e.details.impact
                  .map(
                    (x) =>
                      x.name + " " + money(x.before) + " → " + money(x.after),
                  )
                  .join(", "),
            )
          )
            return;
          proof = e.details.token;
        }
      }
      form("");
      tell("Perubahan tersimpan");
      setTimeout(() => tell(""), 2300);
      await refresh();
    } catch (e) {
      err(e instanceof Error ? e.message : "Periksa riwayat.");
    } finally {
      wait(false);
    }
  }
  async function refresh() {
    const id = ++latest.current;
    load(true);
    try {
      const data = await api<View>("state?" + params);
      if (latest.current === id) {
        if (page === 1 && offset > 0 && !data.items.length) paginate(0);
        set(data);
        stamp(new Date());
        mark(false);
      }
    } catch {
      if (latest.current === id) mark(true);
    } finally {
      if (latest.current === id) load(false);
    }
  }
  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      latest.current++;
      window.removeEventListener("focus", refresh);
    };
  }, [params]);
  useEffect(() => paginate(0), [month, q, wallet, category, kind]);

  function csv() {
    if (confirm("CSV berisi angka asli. Unduh?"))
      location.assign("/api/export?" + params);
  }
  const wallets = (
    <div className="panel">
      <header>
        <h3>Wallet saya</h3>
        <button onClick={() => form("Wallet baru")}>
          <Plus size={16} /> Tambah
        </button>
      </header>
      {s.wallets.map((w) => (
        <div className="row" key={w.id}>
          <span className="icon">
            <Landmark />
          </span>
          <div className="grow">
            {w.name}
            <small>
              {w.id === s.primary ? "Wallet utama" : "Wallet pribadi"}
            </small>
          </div>
          <b>{money(w.balance)}</b>
          {page === 2 && w.id !== s.primary && (
            <button
              onClick={() =>
                save({ action: "default", id: w.id }, crypto.randomUUID())
              }
            >
              Jadikan utama
            </button>
          )}
        </div>
      ))}
    </div>
  );
  const groups = <Groups {...{ s, money, hidden }} />,
    history = (
      <History
        {...{
          money,
          s,
          page,
          go,
          csv,
          openPlan,
          form,
          walletName,
          catName,
          hidden,
        }}
        filtered={q || wallet || category || kind}
      />
    ),
    summary = <Summary {...{ s, money, hidden }} />;

  const opts = s.wallets.map((w) => (
    <option key={w.id} value={w.id}>
      {w.name}
    </option>
  ));
  const cats = s.categories.map((c) => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  ));
  const max = days.reduce((m, d) => Math.max(m, d.i, d.e), 1);
  return (
    <div className="app">
      <aside>
        <Brand />
        <nav>
          {pages.map((n, i) => {
            const Icon = icons[i];
            return (
              <button
                key={n}
                className={
                  (page === i ? "active " : "") +
                  ([2, 3, 4].includes(i) ? "desktop" : i === 6 ? "mobile" : "")
                }
                onClick={() => (i === 5 ? openPlan(0) : go(i))}
              >
                <Icon size={19} />
                {n}
              </button>
            );
          })}
          <button
            className="mobile add"
            onClick={() =>
              form(s.wallets.length ? "Catat transaksi" : "Wallet baru")
            }
          >
            <Plus size={19} />
            Catat
          </button>
        </nav>
        <button
          className="logout"
          onClick={async () => {
            try {
              await api("logout", {});
              location.reload();
            } catch {
              err("Gagal keluar. Periksa server.");
            }
          }}
        >
          <LogOut size={18} /> Keluar
        </button>
      </aside>
      <main className="content">
        <header className="top">
          <h1>{pages[page]}</h1>
          <div className="actions">
            {[0, 1, 4].includes(page) && (
              <input
                aria-label="Periode"
                type="month"
                value={month}
                onChange={(e) => period(e.target.value)}
              />
            )}
            <button
              className="primary desktop"
              onClick={() =>
                form(s.wallets.length ? "Catat transaksi" : "Wallet baru")
              }
            >
              <Plus size={18} /> Catat
            </button>
          </div>
        </header>
        <header className="sync">
          <button
            onClick={() => {
              localStorage.hiddenMoney = hidden ? "0" : "1";
              hide(!hidden);
            }}
          >
            {hidden ? <Eye /> : <EyeOff />}
            {hidden ? "Tampilkan nominal" : "Sembunyikan nominal"}
          </button>
          <button onClick={refresh}>
            {loading
              ? "Memuat…"
              : stale
                ? "Data kedaluwarsa · Coba lagi"
                : "Diperbarui"}{" "}
            {updated.toLocaleTimeString("id-ID")}
          </button>
        </header>
        {notice && (
          <div className="notice" role="status">
            <Check size={16} /> {notice}
          </div>
        )}
        {error && !modal && <strong>{error}</strong>}
        {!s.wallets.length && page !== 3 && page !== 6 ? (
          <div className="panel empty">
            <span className="icon">
              <Wallet />
            </span>
            <h2>Buat wallet pertama</h2>
            <p>
              Mulai dengan uang tunai, rekening bank, atau e-wallet.
              <br />
              Saldo awal tidak dihitung sebagai pemasukan.
            </p>
            <button className="primary" onClick={() => form("Wallet baru")}>
              <Plus size={18} /> Tambah wallet
            </button>
          </div>
        ) : (
          <>
            {(page === 0 || page === 4) && summary}
            {page === 6 && (
              <section className="panel">
                {[2, 3, 4].map((i) => (
                  <button className="row" key={i} onClick={() => go(i)}>
                    {pages[i]}
                    <ChevronRight />
                  </button>
                ))}
              </section>
            )}
            {page === 5 && (
              <Plans
                {...{ s, money, hidden, focus, tab, refresh, transaction }}
                open={openPlan}
                setTab={showTab}
              />
            )}
            {page === 0 && (
              <Overview
                {...{ s, money }}
                open={openPlan}
                setTab={showTab}
                through={horizon}
              />
            )}
            {page === 0 && (
              <div className="columns">
                <div>{history}</div>
                <div>
                  {wallets}
                  {groups}
                </div>
              </div>
            )}
            {page === 1 && (
              <>
                <div className="filters">
                  <input
                    aria-label="Cari transaksi"
                    placeholder="Cari transaksi…"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                  <select
                    aria-label="Filter wallet"
                    value={wallet}
                    onChange={(e) => wf(e.target.value)}
                  >
                    <option value="">Semua wallet</option>
                    {opts}
                  </select>
                  <select
                    aria-label="Filter kategori"
                    value={category}
                    onChange={(e) => cf(e.target.value)}
                  >
                    <option value="">Semua kategori</option>
                    {cats}
                  </select>
                  <select
                    aria-label="Filter jenis"
                    value={kind}
                    onChange={(e) => kf(e.target.value)}
                  >
                    <option value="">Semua jenis</option>
                    <option value="financing">Pembiayaan</option>
                    {Object.entries(types).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      period("");
                      query("");
                      wf("");
                      cf("");
                      kf("");
                    }}
                  >
                    Semua tanggal
                  </button>
                </div>
                {history}
                <header>
                  <button
                    disabled={!offset}
                    onClick={() => paginate(offset - 1)}
                  >
                    Sebelumnya
                  </button>
                  {offset + 1}
                  <button
                    disabled={(offset + 1) * 25 >= s.count}
                    onClick={() => paginate(offset + 1)}
                  >
                    Berikutnya
                  </button>
                </header>
              </>
            )}
            {page === 2 && wallets}
            {page === 3 && (
              <div className="panel">
                <header>
                  <h3>Kategori dan kata kunci</h3>
                  <button onClick={() => form("Kategori baru")}>
                    <Plus size={16} /> Tambah
                  </button>
                </header>
                {s.categories.map((c) => (
                  <button
                    key={c.id}
                    className="row"
                    onClick={() => {
                      setRule(c.id);
                      form("Aturan kategori");
                    }}
                  >
                    <Tag size={18} />
                    <div className="grow">
                      {c.name}
                      <small>{c.keywords || "Belum ada kata kunci"}</small>
                    </div>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            )}
            {page === 4 && (
              <>
                <div className="panel">
                  <header>
                    <h3>Arus kas harian</h3>
                    <b>Bersih {money(s.net)}</b>
                  </header>
                  <p>
                    Pembiayaan masuk {money(s.inflow)} · keluar{" "}
                    {money(s.outflow)}
                  </p>
                  <p>Hijau untuk pemasukan, jingga untuk pengeluaran.</p>
                  {days.length === 0 && <p>Belum ada transaksi.</p>}
                  {days.map((d) => (
                    <div key={d.date} className="row">
                      <b>{short(d.date)}</b>
                      <div className="grow">
                        <progress hidden={hidden} value={d.i} max={max} />
                        <progress
                          hidden={hidden}
                          className="out"
                          value={d.e}
                          max={max}
                        />
                      </div>
                      <div>
                        +{money(d.i)}
                        <small>−{money(d.e)}</small>
                      </div>
                    </div>
                  ))}
                </div>
                {groups}
              </>
            )}
          </>
        )}
      </main>
      {modal && (
        <TransactionForm
          {...{
            modal,
            item,
            s,
            error,
            rule,
            busy,
            hidden,
            money,
            form,
            save,
            types,
          }}
        />
      )}
    </div>
  );
}
async function boot() {
  const root = createRoot(document.getElementById("root")!);
  root.render(<p role="status">Memuat Rupiahku…</p>);
  try {
    const status = await api<{
      active: boolean;
      setup: boolean;
      cloud?: boolean;
    }>("status");
    root.render(
      status.active ? (
        <Dashboard
          initial={await api<View>("state?month=" + today().slice(0, 7))}
        />
      ) : (
        <Login setup={status.setup} cloud={status.cloud} />
      ),
    );
  } catch {
    root.render(<p>Gagal memuat aplikasi. Periksa server dan muat ulang.</p>);
  }
}
void boot();
