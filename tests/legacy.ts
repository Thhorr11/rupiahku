import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { z } from "zod";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
export class Problem extends Error {}
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new Problem(msg);
}
const name = z.string().trim().min(1).max(80);
const id = z.number().int().positive();
const amount = z.number().int().positive().max(1e14);
const tx = z.object({
  kind: z.enum(["expense", "income", "transfer"]),
  amount,
  wallet: id,
  to: id.optional(),
  category: id.optional(),
  date: z.iso.date(),
  description: name,
  confirm: z.boolean().optional(),
});
const commands = z.discriminatedUnion("action", [
  tx.extend({ action: z.literal("create") }),
  tx.extend({ action: z.literal("edit"), id, version: id }),
  z.object({
    action: z.literal("void"),
    id,
    version: id,
    confirm: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("wallet"),
    name,
    opening: amount.or(z.literal(0)),
  }),
  z.object({ action: z.literal("default"), id }),
  z.object({
    action: z.literal("category"),
    name,
    keywords: z.string().trim().max(200),
  }),
  z.object({
    action: z.literal("rules"),
    id,
    keywords: z.string().trim().max(200),
  }),
]);
export type Wallet = { id: number; name: string; balance: number };
export type Category = { id: number; name: string; keywords: string };
export type Item = {
  id: number;
  version: number;
  kind: "income" | "expense" | "transfer";
  date: string;
  description: string;
  amount: number;
  wallet: number;
  to?: number;
  category?: number;
};
export type State = {
  wallets: Wallet[];
  categories: Category[];
  items: Item[];
  primary: number;
  today: string;
};
export function ledger(path: string) {
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS config(key TEXT PRIMARY KEY,value TEXT NOT NULL);" +
      "CREATE TABLE IF NOT EXISTS wallet(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,opening INTEGER NOT NULL);" +
      "CREATE TABLE IF NOT EXISTS category(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE,keywords TEXT NOT NULL);" +
      "CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY,request TEXT UNIQUE,hash TEXT,actor TEXT,command TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);" +
      "CREATE TABLE IF NOT EXISTS revision(id INTEGER,version INTEGER,seq INTEGER REFERENCES audit(seq),payload TEXT,PRIMARY KEY(id,version));" +
      "CREATE TABLE IF NOT EXISTS entry(id INTEGER,version INTEGER,wallet INTEGER REFERENCES wallet(id),delta INTEGER,FOREIGN KEY(id,version) REFERENCES revision(id,version));" +
      "CREATE INDEX IF NOT EXISTS entries ON entry(id,version);" +
      "CREATE VIEW IF NOT EXISTS current AS SELECT id,max(version) AS version FROM revision GROUP BY id",
  );
  const get = (k: string) =>
    db.prepare("SELECT value FROM config WHERE key=?").get(k)?.value as
      string | undefined;
  const set = (k: string, v: string) =>
    db.prepare("INSERT OR REPLACE INTO config VALUES(?,?)").run(k, v);
  for (const [n, k] of [
    ["Tanpa kategori", ""],
    ["Makanan", "nasi, kopi, makan, bakso, sarapan"],
    ["Transportasi", "bensin, ojek, tol, parkir"],
    ["Belanja", "belanja, baju"],
    ["Tagihan", "listrik, internet, pulsa"],
    ["Kesehatan", "obat, dokter"],
    ["Pendidikan", "buku, kuliah"],
    ["Pendapatan", "gaji, uang bulanan, bonus"],
  ])
    db.prepare("INSERT OR IGNORE INTO category(name,keywords) VALUES(?,?)").run(
      n,
      k,
    );
  function wallets() {
    return db
      .prepare(
        "SELECT w.id,w.name,w.opening+coalesce(sum(x.delta),0) balance FROM wallet w LEFT JOIN (SELECT wallet,delta FROM entry JOIN current USING(id,version)) x ON w.id=x.wallet GROUP BY w.id",
      )
      .all() as Wallet[];
  }
  const categories = () =>
    db.prepare("SELECT * FROM category ORDER BY id").all() as Category[];
  function state(): State {
    return {
      wallets: wallets(),
      categories: categories(),
      items: db
        .prepare(
          "SELECT payload FROM revision JOIN current USING(id,version) WHERE payload IS NOT NULL ORDER BY id DESC",
        )
        .all()
        .map((r) => JSON.parse(String(r.payload))),
      primary: Number(get("primary") || 0),
      today: today(),
    };
  }
  function write(data: unknown, key: string, actor = "web") {
    const parsed = commands.safeParse(data);
    check(parsed.success, "Periksa kolom, tanggal, dan nominal rupiah.");
    const d = parsed.data,
      raw = JSON.stringify(d),
      hash = createHash("sha256").update(raw).digest("hex");
    db.exec("BEGIN IMMEDIATE");
    try {
      const old = db.prepare("SELECT hash FROM audit WHERE request=?").get(key);
      if (old) {
        check(old.hash === hash, "Kunci permintaan sudah digunakan.");
        db.exec("COMMIT");
        return;
      }
      const seq = Number(
        db
          .prepare(
            "INSERT INTO audit(request,hash,actor,command) VALUES(?,?,?,?)",
          )
          .run(key, hash, actor, raw).lastInsertRowid,
      );
      const before = wallets(),
        exists = (i: number) => before.some((w) => w.id === i);
      if (d.action === "wallet") {
        const i = db
          .prepare("INSERT INTO wallet(name,opening) VALUES(?,?)")
          .run(d.name, d.opening).lastInsertRowid;
        if (!get("primary")) set("primary", String(i));
      } else if (d.action === "default") {
        check(exists(d.id), "Wallet tidak ditemukan.");
        set("primary", String(d.id));
      } else if (d.action === "category")
        db.prepare("INSERT INTO category(name,keywords) VALUES(?,?)").run(
          d.name,
          d.keywords,
        );
      else if (d.action === "rules")
        check(
          db
            .prepare("UPDATE category SET keywords=? WHERE id=?")
            .run(d.keywords, d.id).changes,
          "Kategori tidak ditemukan.",
        );
      else {
        const i = d.action === "create" ? seq : d.id,
          v = d.action === "create" ? 1 : d.version + 1;
        if (v > 1) {
          const last = db
            .prepare(
              "SELECT version,payload FROM revision WHERE id=? ORDER BY version DESC LIMIT 1",
            )
            .get(i);
          check(
            last?.payload && last.version === v - 1,
            "Transaksi berubah. Muat ulang halaman.",
          );
          if (d.action === "edit")
            check(
              JSON.parse(String(last.payload)).kind === d.kind,
              "Jenis transaksi tidak dapat diubah.",
            );
        }
        const add = db.prepare("INSERT INTO revision VALUES(?,?,?,?)");
        if (d.action === "void") add.run(i, v, seq, null);
        else {
          check(
            exists(d.wallet) && d.date <= today(),
            "Wallet atau tanggal tidak sesuai.",
          );
          const transfer = d.kind === "transfer";
          if (transfer)
            check(
              d.to && exists(d.to) && d.to !== d.wallet,
              "Pilih dua wallet yang berbeda.",
            );
          else
            check(
              categories().some((c) => c.id === d.category),
              "Pilih kategori.",
            );
          const item: Item = {
            id: i,
            version: v,
            kind: d.kind,
            date: d.date,
            description: d.description,
            amount: d.amount,
            wallet: d.wallet,
            ...(transfer ? { to: d.to } : { category: d.category }),
          };
          add.run(i, v, seq, JSON.stringify(item));
          const entry = db.prepare("INSERT INTO entry VALUES(?,?,?,?)");
          entry.run(i, v, d.wallet, d.kind === "income" ? d.amount : -d.amount);
          if (transfer) entry.run(i, v, d.to!, d.amount);
        }
        check(
          d.confirm ||
            !wallets().some(
              (w) =>
                w.balance < 0 &&
                w.balance < before.find((b) => b.id === w.id)!.balance,
            ),
          "Saldo akan negatif. Lanjutkan?",
        );
      }
      check(
        Number.isSafeInteger(
          wallets().reduce((n, w) => n + Math.abs(w.balance), 0),
        ),
        "Saldo terlalu besar.",
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      if (String(e).includes("UNIQUE"))
        throw new Problem("Nama sudah dipakai.");
      throw e;
    }
  }
  return { db, get, set, state, write };
}
export function parse(text: string, s: State) {
  const error = "Kirim satu nominal yang jelas, misalnya “Nasi goreng 10k”.";
  check(s.primary, "Buat wallet di dashboard terlebih dahulu.");
  const m = text
    .trim()
    .match(/^([^\d]+?)\s+(?:rp\s*)?(\d+(?:[.,]\d+)*)\s*(k|rb|ribu|jt|juta)?$/i);
  check(m && !/[+\-]$/.test(m[1]), error);
  const [, desc, n, u] = m;
  check(
    u ? /^\d+([.,]\d{1,2})?$/.test(n) : /^\d{1,3}(\.\d{3})+$|^\d+$/.test(n),
    error,
  );
  const [whole, frac = ""] = n.split(/[.,]/);
  const value = u
    ? (Number(whole + frac) * (/^j/i.test(u) ? 1e6 : 1000)) / 10 ** frac.length
    : Number(n.replaceAll(".", ""));
  check(amount.safeParse(value).success, error);
  const lower = desc.toLowerCase();
  check(
    !/\b(transfer|pindah|kemarin|besok|refund|utang)\b/.test(lower),
    "Gunakan form web untuk transaksi khusus.",
  );
  const matches = s.categories
    .flatMap((c) =>
      c.keywords
        .toLowerCase()
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k && lower.includes(k))
        .map((k) => ({ id: c.id, len: k.length })),
    )
    .sort((a, b) => b.len - a.len);
  check(
    !matches.some((x) => x.len === matches[0].len && x.id !== matches[0].id),
    "Pilih kategori secara manual di web.",
  );
  return {
    action: "create",
    kind: /\b(masuk|gaji|bonus|pendapatan)\b/.test(lower)
      ? "income"
      : "expense",
    description: desc.trim(),
    amount: value,
    category: matches[0]?.id || 1,
    wallet: s.primary,
    date: s.today,
  };
}
