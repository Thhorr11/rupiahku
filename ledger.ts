import { planning, applyPlan, type Planning } from "./planning.ts";

type Result = {
  seq: number;
  replay?: boolean;
  id?: number;
  version?: number;
  impact?: { name: string; before: number; after: number }[];
  preview?: Planning;
};
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { commands, check, Problem, today, type Item } from "./domain.ts";
export * from "./domain.ts";
import { repository } from "./repository.ts";
import { randomUUID } from "node:crypto";
import { version, upgrade } from "./migration.ts";
export function ledger(path: string) {
  const db = new DatabaseSync(path);
  const fresh = !db
    .prepare("SELECT 1 FROM sqlite_master WHERE type='table'")
    .get();
  if (!fresh && version(db) !== 1) {
    db.close();
    throw new Problem(
      "Skema lama atau tidak didukung. Periksa panduan migrasi di README.",
    );
  }
  const { get, set, state, wallets, categories } = repository(db);
  if (fresh) upgrade(db);
  const approvals = new Map<string, { bind: string; expires: number }>();
  function write(
    data: unknown,
    key: string,
    actor = "web",
    proof = "",
    preview = false,
    expectedSeq?: number,
    through?: string,
  ): Result {
    const parsed = commands.safeParse(data);
    check(parsed.success, "Periksa kolom, tanggal, dan nominal rupiah.");
    const d = parsed.data,
      raw = JSON.stringify(d),
      hash = createHash("sha256").update(raw).digest("hex");
    db.exec("BEGIN IMMEDIATE");
    try {
      const old = db
        .prepare("SELECT seq,hash FROM audit WHERE request=?")
        .get(key);
      if (old) {
        check(
          old.hash === hash,
          "Kunci permintaan sudah digunakan.",
          "KEY_REUSED",
        );
        const receipt = db
          .prepare("SELECT result FROM receipt WHERE seq=?")
          .get(old.seq);
        const result: Result = receipt
          ? JSON.parse(String(receipt.result))
          : { seq: Number(old.seq) };
        db.exec("COMMIT");
        return { ...result, replay: true };
      }
      const seq = Number(
        db
          .prepare(
            "INSERT INTO audit(request,hash,actor,command) VALUES(?,?,?,?)",
          )
          .run(key, hash, actor, raw).lastInsertRowid,
      );
      check(
        expectedSeq === undefined || seq === expectedSeq,
        "Data berubah. Tinjau kembali.",
        "VERSION_CONFLICT",
      );
      let plan: number | undefined, entity: number | undefined;
      const before = wallets(),
        exists = (i: number) => before.some((w) => w.id === i);
      if (d.action === "wallet") {
        const i = db
          .prepare("INSERT INTO wallet(name,opening) VALUES(?,?)")
          .run(d.name, d.opening).lastInsertRowid;
        entity = Number(i);
        if (!get("primary")) set("primary", String(i));
      } else if (d.action === "default") {
        check(exists(d.id), "Wallet tidak ditemukan.");
        set("primary", String(d.id));
      } else if (d.action === "category")
        entity = Number(
          db
            .prepare("INSERT INTO category(name,keywords) VALUES(?,?)")
            .run(d.name, d.keywords).lastInsertRowid,
        );
      else if (d.action === "rules")
        check(
          db
            .prepare("UPDATE category SET keywords=? WHERE id=?")
            .run(d.keywords, d.id).changes,
          "Kategori tidak ditemukan.",
        );
      else if (
        d.action === "create" ||
        d.action === "edit" ||
        d.action === "void"
      ) {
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
            "VERSION_CONFLICT",
          );
          check(
            !JSON.parse(String(last.payload)).source,
            "Buka detail rencana.",
            "VERSION_CONFLICT",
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
      } else plan = applyPlan(db, d, seq, planning(db, before));
      const after = wallets();
      const projection = planning(db, after, through);
      const detail = projection.plans.find((p) => p.id === plan);
      const ref = db
        .prepare("SELECT id,version FROM revision WHERE seq=?")
        .get(seq);

      check(
        Number.isSafeInteger(
          after.reduce((n, w) => n + Math.abs(w.balance), 0),
        ),
        "Saldo terlalu besar.",
      );
      const impact = after
        .map((w) => ({
          name: w.name,
          before: before.find((x) => x.id === w.id)?.balance ?? 0,
          after: w.balance,
        }))
        .filter((x) => x.before !== x.after);
      const bind = JSON.stringify([key, hash, actor, seq, impact]);
      for (const [id, a] of approvals)
        if (a.expires <= Date.now()) approvals.delete(id);
      if (
        impact.some((x) => x.after < 0 && x.after < x.before) &&
        approvals.get(proof)?.bind !== bind
      ) {
        const token = randomUUID();
        approvals.set(token, { bind, expires: Date.now() + 120000 });
        throw new Problem(
          "Saldo akan negatif. Lanjutkan?",
          "NEGATIVE_BALANCE",
          { token, impact },
        );
      }
      // Validate gross flows before commit, even when offsetting entries hide an overflow.
      const totals = db.prepare(`SELECT json_extract(payload,'$.kind') kind,
sum(json_extract(payload,'$.amount')) gross FROM revision JOIN current USING(id,version)
WHERE payload IS NOT NULL AND json_extract(payload,'$.kind') IN ('income','expense') GROUP BY kind`);
      totals.setReadBigInts(true);
      for (const row of totals.all())
        check(
          Number.isSafeInteger(Number(row.gross)),
          "Total arus terlalu besar.",
        );
      const result = {
        seq,
        impact,
        id: plan ?? entity ?? Number(ref?.id ?? ("id" in d ? d.id : seq)),
        version: detail?.version ?? Number(ref?.version ?? 1),
      };
      db.prepare("INSERT INTO receipt VALUES(?,?,?)").run(
        seq,
        plan ?? null,
        JSON.stringify(result),
      );
      db.exec(preview ? "ROLLBACK" : "COMMIT");
      return preview ? { ...result, preview: projection } : result;
    } catch (e) {
      db.exec("ROLLBACK");
      if (String(e).includes("UNIQUE"))
        throw new Problem("Nama sudah dipakai.");
      throw e;
    }
  }
  return { db, get, set, state, write };
}
