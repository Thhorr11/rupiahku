import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { defaults } from "../categories.ts";
import {
  commands,
  check,
  Problem,
  safe,
  sum,
  today,
  monthDate,
  type State,
  type Item,
  type Command,
} from "../domain.ts";
import { project, planChanges, type Statement } from "../planning.ts";
import { report, type Filter } from "../report.ts";

type Param = string | number | null;
export type Query = (
  sql: string,
  args?: Param[],
) => Promise<Record<string, unknown>[]>;
export type Database = <T>(work: (query: Query) => Promise<T>) => Promise<T>;
type Source = Parameters<typeof project>[0];
export const saveBody = z.strictObject({
  key: z.string().uuid(),
  command: commands,
  proof: z.string().max(128).optional(),
  expectedSeq: z.number().int().positive().optional(),
  preview: z.boolean().optional(),
});
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");

// One PostgreSQL snapshot. json aggregates preserve dates as YYYY-MM-DD and
// convert int8 to numbers consistently across the wire and in tests.
const snapshot = `
with active as (select r.* from revision r join current_revision c using(id,version) where r.payload is not null),
balances as (select w.id,w.name,w.opening+coalesce(x.amount,0) balance from wallet w left join
(select wallet,sum(delta) amount from entry join active using(id,version) group by wallet) x on w.id=x.wallet),
history as (select (exists(select 1 from revision t where t.id=v.id and t.payload is null))::int reversed,
 r.seq,r.plan,to_char(a.created at time zone 'UTC','YYYY-MM-DD HH24:MI:SS') created,
 a.command::json->>'action' action,a.command::json->>'reason' reason,v.id tx
 from receipt r join audit a using(seq) left join revision v using(seq) where r.plan is not null)
select
(select json_agg(b order by id) from balances b) wallets,
(select json_agg(c order by id) from category c) categories,
(select value from config where key='primary') main,
(select json_agg(payload::json order by payload::json->>'date' desc,id desc) from active) items,
(select json_agg(p order by id desc) from plan p) plans,
(select json_agg(b order by date,n) from due b) bills,
(select json_agg(p order by date desc,id desc) from payment p) payments,
(select json_agg(e order by id) from reserve_event e) events,
(select json_agg(h order by seq desc) from history h) history`;
export async function state(q: Query, f: Filter, all = false) {
  const [row] = await q(snapshot);
  const day = today();
  const s: State = {
    today: day,
    primary: Number(row.main || 0),
    wallets: (row.wallets ?? []) as State["wallets"],
    categories: (row.categories ?? []) as State["categories"],
    items: (row.items ?? []) as Item[],
  };
  sum(s.wallets.map((w) => Math.abs(w.balance)));
  const source: Source = {
    rows: (row.plans ?? []) as Source["rows"],
    bills: (row.bills ?? []) as Source["bills"],
    payments: (row.payments ?? []) as Source["payments"],
    events: (row.events ?? []) as Source["events"],
    history: (row.history ?? []) as Source["history"],
  };
  return {
    ...report(s, f, all),
    planning: project(
      source,
      s.wallets,
      f.through ?? monthDate(day, 0, true),
      day,
    ),
  };
}
type View = Awaited<ReturnType<typeof state>>;
async function ordinary(
  q: Query,
  d: Extract<Command, { action: "create" | "edit" | "void" }>,
  seq: number,
  s: View,
) {
  const id = d.action === "create" ? seq : d.id,
    version = d.action === "create" ? 1 : d.version + 1;
  if (d.action !== "create") {
    const [old] = await q(
      "select version,payload from revision where id=$1 order by version desc limit 1",
      [id],
    );
    check(
      old?.payload && old.version === d.version,
      "Transaksi berubah. Muat ulang.",
      "VERSION_CONFLICT",
    );
    const item: Item = JSON.parse(String(old.payload));
    check(!item.source, "Buka detail rencana.", "VERSION_CONFLICT");
    check(
      d.action === "void" || item.kind === d.kind,
      "Jenis transaksi tidak dapat diubah.",
    );
  }
  if (d.action === "void")
    await q("insert into revision values($1,$2,$3,null)", [id, version, seq]);
  else {
    const exists = (i: number) => s.wallets.some((w) => w.id === i);
    check(exists(d.wallet) && d.date <= s.today, "Periksa tanggal dan wallet.");
    const transfer = d.kind === "transfer";
    if (transfer)
      check(
        d.to && d.to !== d.wallet && exists(d.to),
        "Pilih dua wallet berbeda.",
      );
    else
      check(
        s.categories.some((x) => x.id === d.category),
        "Pilih kategori.",
      );
    const item: Item = {
      id,
      version,
      kind: d.kind,
      date: d.date,
      description: d.description,
      amount: d.amount,
      wallet: d.wallet,
      ...(transfer ? { to: d.to } : { category: d.category }),
    };
    await q("insert into revision values($1,$2,$3,$4)", [
      id,
      version,
      seq,
      JSON.stringify(item),
    ]);
    await q("insert into entry values($1,$2,$3,$4)", [
      id,
      version,
      d.wallet,
      d.kind === "income" ? d.amount : -d.amount,
    ]);
    if (transfer)
      await q("insert into entry values($1,$2,$3,$4)", [
        id,
        version,
        d.to!,
        d.amount,
      ]);
  }
  return { id, version };
}
async function apply(q: Query, d: Command, seq: number, s: View) {
  let id = seq,
    version = 1,
    plan: number | null = null;
  switch (d.action) {
    case "wallet": {
      const [row] = await q(
        "insert into wallet(name,opening) values($1,$2) returning id",
        [d.name, d.opening],
      );
      id = safe(Number(row.id));
      if (!s.primary)
        await q("insert into config values('primary',$1)", [String(id)]);
      break;
    }
    case "default":
      check(
        s.wallets.some((x) => x.id === d.id),
        "Wallet tidak ditemukan.",
      );
      id = d.id;
      await q(
        "insert into config values('primary',$1) on conflict(key) do update set value=excluded.value",
        [String(id)],
      );
      break;
    case "category": {
      const [row] = await q(
        "insert into category(id,name,keywords) select coalesce(max(id),0)+1,$1,$2 from category returning id",
        [d.name, d.keywords],
      );
      id = safe(Number(row.id));
      break;
    }
    case "rules":
      id = d.id;
      check(
        (
          await q("update category set keywords=$1 where id=$2 returning id", [
            d.keywords,
            id,
          ])
        ).length,
        "Kategori tidak ditemukan.",
      );
      break;
    case "create":
    case "edit":
    case "void":
      ({ id, version } = await ordinary(q, d, seq, s));
      break;
    default: {
      const changes: Statement[] = [];
      id = plan = planChanges(changes, s.categories, d, seq, s.planning);
      version = "expectedVersion" in d ? d.expectedVersion + 1 : 1;
      for (const { sql, args } of changes) {
        // Only internal SQL constants from planChanges enter this adapter.
        let i = 0;
        await q(
          sql.replaceAll("?", () => "$" + ++i),
          args,
        );
      }
    }
  }
  return { id, plan, version };
}

function confirmImpact(
  secret: string,
  bind: string,
  proof: string | undefined,
  impact: unknown,
) {
  const sign = (time: string) =>
    createHmac("sha256", secret)
      .update(time + "|" + bind)
      .digest("hex");
  const [expires, signature] = proof?.split(".") ?? [];
  if (
    Number(expires) > Date.now() &&
    /^[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(Buffer.from(sign(expires)), Buffer.from(signature))
  )
    return;
  const time = String(Date.now() + 120000);
  throw new Problem("Saldo akan negatif. Lanjutkan?", "NEGATIVE_BALANCE", {
    token: time + "." + sign(time),
    impact,
  });
}

export async function write(
  q: Query,
  body: z.infer<typeof saveBody>,
  f: Filter,
  owner: string,
  secret: string,
) {
  // Single-owner ledger. Serialize across serverless workers and check replay
  // before optimistic versions. PostgreSQL sequences do not roll back, so
  // allocate the audit ID under the lock, including for previews.
  await q("select pg_advisory_xact_lock(714962031)");
  const raw = JSON.stringify(body.command),
    hash = digest(raw),
    key = "web:" + body.key;
  const [old] = await q(
    "select a.seq,a.hash,r.result from audit a left join receipt r using(seq) where request=$1",
    [key],
  );
  if (old) {
    check(old.hash === hash, "Kunci permintaan sudah digunakan.", "KEY_REUSED");
    return {
      ...(await state(q, f)),
      result: {
        ...(old.result ? JSON.parse(String(old.result)) : {}),
        seq: Number(old.seq),
        replay: true,
      },
    };
  }
  await q("savepoint changes");
  const [next] = await q("select coalesce(max(seq),0)+1 as n from audit");
  const seq = safe(Number(next.n));
  check(
    body.expectedSeq === undefined || seq === body.expectedSeq,
    "Data berubah. Tinjau kembali.",
    "VERSION_CONFLICT",
  );
  if (seq === 1) {
    await q(
      "insert into category(id,name,keywords) select * from json_to_recordset($1::json) as x(id bigint,name text,keywords text) where not exists(select 1 from category)",
      [
        JSON.stringify(
          defaults.map(([name, keywords], i) => ({
            id: i + 1,
            name,
            keywords,
          })),
        ),
      ],
    );
  }
  const before = await state(q, { page: 0 });
  await q(
    "insert into audit(seq,request,hash,actor,command) values($1,$2,$3,$4,$5)",
    [seq, key, hash, owner, raw],
  );
  const { id, plan, version } = await apply(q, body.command, seq, before);
  const after = await state(q, { page: 0 });
  safe(after.income + after.inflow);
  safe(after.expense + after.outflow);
  const impact = after.wallets
    .map((w) => ({
      name: w.name,
      before: before.wallets.find((b) => b.id === w.id)?.balance ?? 0,
      after: w.balance,
    }))
    .filter((x) => x.before !== x.after);
  if (impact.some((x) => x.after < 0 && x.after < x.before))
    confirmImpact(
      secret,
      JSON.stringify([owner, key, hash, seq, impact]),
      body.proof,
      impact,
    );
  const result = { seq, id, version, impact };
  if (body.preview) {
    const preview = f.through ? (await state(q, f)).planning : after.planning;
    await q("rollback to savepoint changes");
    return { ...(await state(q, f)), result: { ...result, preview } };
  }
  await q("insert into receipt values($1,$2,$3)", [
    seq,
    plan,
    JSON.stringify(result),
  ]);
  return { ...(await state(q, f)), result };
}
