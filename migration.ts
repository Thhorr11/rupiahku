import { DatabaseSync, backup } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
export const version = (db: DatabaseSync) =>
  Number(db.prepare("pragma user_version").get()?.user_version);
const schema = `
CREATE TABLE plan(
 id INTEGER PRIMARY KEY REFERENCES audit(seq),kind TEXT NOT NULL CHECK(kind IN ('saving','debt','credit')),
 name TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),date TEXT NOT NULL,deadline TEXT,note TEXT NOT NULL,
 wallet INTEGER REFERENCES wallet(id),version INTEGER NOT NULL CHECK(version>0),closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN(0,1))
) STRICT;
CREATE TABLE due(
 id INTEGER PRIMARY KEY,plan INTEGER NOT NULL REFERENCES plan(id),n INTEGER NOT NULL,date TEXT NOT NULL,
 principal INTEGER NOT NULL CHECK(principal>=0),interest INTEGER NOT NULL CHECK(interest>=0),fee INTEGER NOT NULL CHECK(fee>=0),
 UNIQUE(plan,n),CHECK(principal+interest+fee>0)
) STRICT;
CREATE INDEX deadlines ON due(date);
CREATE TABLE payment(
 id INTEGER PRIMARY KEY REFERENCES audit(seq),due INTEGER NOT NULL REFERENCES due(id),wallet INTEGER NOT NULL REFERENCES wallet(id),date TEXT NOT NULL,
 principal INTEGER NOT NULL CHECK(principal>=0),interest INTEGER NOT NULL CHECK(interest>=0),fee INTEGER NOT NULL CHECK(fee>=0),
 used INTEGER NOT NULL CHECK(used>=0),cancel INTEGER UNIQUE REFERENCES audit(seq),reason TEXT,
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision=1),FOREIGN KEY(id,revision) REFERENCES revision(id,version),
 CHECK(principal+interest+fee>0)
) STRICT;
CREATE INDEX paid ON payment(due);
CREATE TABLE reserve_event(
 id INTEGER PRIMARY KEY REFERENCES audit(seq),wallet INTEGER NOT NULL REFERENCES wallet(id),
 goal INTEGER REFERENCES plan(id),due INTEGER REFERENCES due(id),delta INTEGER NOT NULL CHECK(delta!=0),
 reversal INTEGER UNIQUE REFERENCES reserve_event(id),CHECK((goal IS NULL)!=(due IS NULL))
) STRICT;
CREATE INDEX goals ON reserve_event(goal,wallet);
CREATE INDEX bills ON reserve_event(due,wallet);
CREATE TABLE receipt(seq INTEGER PRIMARY KEY REFERENCES audit(seq),plan INTEGER REFERENCES plan(id),result TEXT NOT NULL) STRICT;
CREATE INDEX history ON receipt(plan,seq);
CREATE INDEX revision_request ON revision(seq);
PRAGMA user_version=1;
`;
export function verify(db: DatabaseSync) {
  if (
    db.prepare("pragma integrity_check").get()?.integrity_check !== "ok" ||
    db.prepare("pragma foreign_key_check").get()
  )
    throw Error("Integritas SQLite gagal");
}
export function fingerprint(db: DatabaseSync, legacy = false) {
  verify(db);
  const h = createHash("sha256");
  const queries = [
    "config",
    "wallet",
    "category",
    "audit",
    "revision",
    "entry",
    ...(!legacy && version(db) === 1
      ? ["plan", "due", "payment", "reserve_event", "receipt"]
      : []),
  ].map((t) => "SELECT * FROM " + t + " ORDER BY rowid");
  queries.push(
    "SELECT * FROM current ORDER BY id",
    "SELECT w.id,w.opening+coalesce(sum(delta),0) balance FROM wallet w LEFT JOIN (SELECT wallet,delta FROM entry JOIN current USING(id,version)) e ON w.id=e.wallet GROUP BY w.id ORDER BY w.id",
    "SELECT json_extract(payload,'$.category') c,json_extract(payload,'$.kind') k,sum(json_extract(payload,'$.amount')-coalesce(json_extract(payload,'$.principal'),0)) total FROM revision JOIN current USING(id,version) WHERE payload IS NOT NULL GROUP BY c,k ORDER BY c,k",
  );
  for (const q of queries) {
    h.update(q);
    for (const row of db.prepare(q).iterate()) h.update(JSON.stringify(row));
  }
  return h.digest("hex");
}
export function upgrade(db: DatabaseSync, fail = false, expected?: string) {
  if (version(db) === 1) return;
  if (version(db) !== 0) throw Error("Versi tidak didukung");
  db.exec("BEGIN IMMEDIATE");
  try {
    const before = fingerprint(db, true);
    if (expected && expected !== before)
      throw Error("Ada perubahan setelah snapshot");
    db.exec(schema);
    if (fail || before !== fingerprint(db, true))
      throw Error("Migrasi dibatalkan");
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
async function copy(source: string, target: string) {
  if (existsSync(target)) throw Error("Tujuan sudah ada");
  const db = new DatabaseSync(source, { readOnly: true });
  try {
    db.exec("BEGIN");
    const expected = fingerprint(db);
    await backup(db, target);
    const out = new DatabaseSync(target, { readOnly: true });
    try {
      if (version(out) !== version(db) || fingerprint(out) !== expected)
        throw Error("Salinan berbeda");
    } finally {
      out.close();
    }
    return expected;
  } finally {
    db.close();
  }
}
export async function restore(source: string, dir: string) {
  mkdirSync(dir, { recursive: true });
  if (readdirSync(dir).length) throw Error("Gunakan direktori kosong");
  await copy(source, join(dir, "finance.sqlite"));
}
export async function maintain(
  dir: string,
  mode: "backup" | "simulate" | "apply",
  fail = false,
) {
  const file = join(dir, "finance.sqlite"),
    folder = join(dir, "backups");
  mkdirSync(folder, { recursive: true });
  const snapshot = join(
    folder,
    new Date().toISOString().replaceAll(":", "-") +
      "-" +
      randomUUID() +
      ".sqlite",
  );
  const expected = await copy(file, snapshot);
  if (mode !== "backup") {
    let path = file;
    if (mode === "simulate") {
      const temp = join(folder, "simulation-" + randomUUID());
      await restore(snapshot, temp);
      path = join(temp, "finance.sqlite");
    }
    const db = new DatabaseSync(path);
    try {
      if (fingerprint(db) !== expected)
        throw Error("Ada perubahan setelah backup");
      upgrade(db, fail, expected);
      verify(db);
    } finally {
      db.close();
    }
  }
  return snapshot;
}
