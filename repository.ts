import { DatabaseSync } from "node:sqlite";
import { today, type State, type Wallet, type Category } from "./domain.ts";
export function repository(db: DatabaseSync) {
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
  function state(limit = -1): State {
    return {
      wallets: wallets(),
      categories: categories(),
      items: db
        .prepare(
          "SELECT payload FROM revision JOIN current USING(id,version) WHERE payload IS NOT NULL ORDER BY id DESC LIMIT ?",
        )
        .all(limit)
        .map((r) => JSON.parse(String(r.payload))),
      primary: Number(get("primary") || 0),
      today: today(),
    };
  }
  return { get, set, state, wallets, categories };
}
