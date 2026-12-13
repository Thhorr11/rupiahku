import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID, X509Certificate } from "node:crypto";
import { supabaseCA } from "./cloud/supabase-ca.ts";
import { PGlite } from "@electric-sql/pglite";
import { cloudApp } from "./cloud/app.ts";
import { dispatch } from "./cloud/dispatch.ts";
import { filters } from "./report.ts";
import { settings } from "./cloud/runtime.ts";
import { databaseDiagnostic } from "./cloud/diagnostic.ts";

test("Rewrite Vercel menghapus parameter rute dan mempertahankan filter ketat", () => {
  for (const pathname of ["state", "handler"]) {
    const req = dispatch(
      new Request(
        "https://example.test/api/" +
          pathname +
          "?month=2026-12&endpoint=state&path=state",
      ),
    );
    const url = new URL(req.url);
    assert.equal(url.pathname, "/api/state");
    assert.deepEqual(filters.parse(Object.fromEntries(url.searchParams)), {
      month: "2026-12",
      page: 0,
    });
  }
  const req = dispatch(
    new Request(
      "https://example.test/api/handler?endpoint=export&path=export&q=kopi&extra=1",
    ),
  );
  const url = new URL(req.url);
  assert.equal(url.searchParams.get("q"), "kopi");
  assert.throws(() => filters.parse(Object.fromEntries(url.searchParams)));
});

test("CA Supabase resmi untuk TLS PostgreSQL", () => {
  const root = new X509Certificate(supabaseCA);
  assert.ok(root.ca && root.verify(root.publicKey));
  assert.equal(
    root.fingerprint256,
    "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
  );
  assert.ok(
    Date.parse(root.validTo) > Date.now(),
    "Perbarui sertifikat CA dari Supabase",
  );
});

test("Diagnostik pooler membedakan kesalahan tanpa mencetak detail privat", () => {
  const secret = randomUUID();
  for (const [error, label] of [
    [{ code: "28P01", message: secret }, "DB_PASSWORD"],
    [
      { code: "XX000", message: "Tenant or user not found " + secret },
      "POOLER_PROJECT",
    ],
    [
      { cause: { code: "SELF_SIGNED_CERT_IN_CHAIN", message: secret } },
      "TLS_CA",
    ],
    [{ errors: [{ code: "ENOTFOUND", hostname: secret }] }, "DNS"],
    [{ code: "CONNECT_TIMEOUT", message: secret }, "TIMEOUT"],
    [{ code: secret, message: secret }, "DB_UNKNOWN"],
  ] as const) {
    const result = databaseDiagnostic(error);
    assert.equal(result.startsWith(label), true);
    assert.equal(result.includes(secret), false);
  }
});
import type { Database, Query } from "./cloud/store.ts";

test("Cloud menolak konfigurasi kosong atau pooler project lain", () => {
  assert.throws(() => settings({}));
  const env = {
    VITE_SUPABASE_URL: "https://fixture.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
    OWNER_USER_ID: randomUUID(),
    DATABASE_URL:
      "postgresql://postgres.fixture:test@aws-0-test.pooler.supabase.com:6543/postgres",
  };
  assert.equal(settings(env).owner, env.OWNER_USER_ID);
  assert.throws(() =>
    settings({ ...env, VITE_SUPABASE_URL: "https://other.supabase.co" }),
  );
});
test("Cloud PostgreSQL · akses pemilik, sesi lintas instance, ledger, preview dan rollback", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec("create role anon;create role authenticated;");
  await pg.exec(readFileSync("supabase/001_rupiahku.sql", "utf8"));
  const db: Database = (work) =>
    pg.transaction(async (tx) => {
      await tx.exec("set local search_path = rupiahku, pg_catalog");
      const query: Query = async (sql, args) =>
        (await tx.query<Record<string, unknown>>(sql, args)).rows;
      return work(query);
    });
  const owner = randomUUID(),
    secret = randomUUID(),
    password = randomUUID();
  const instance = () =>
    cloudApp({
      db,
      owner,
      secret,
      authenticate: async (email, p) =>
        p === password && email === "owner@example.test" ? owner : randomUUID(),
    });
  const host = "example.test",
    origin = "https://" + host;
  let cookie = "";
  const call = (path: string, body?: object, site = origin) =>
    instance().request(origin + "/api/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        host,
        cookie,
        origin: site,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  const login = { setup: false, email: "owner@example.test", password };
  for (const route of [
    "state",
    "planning",
    "planning/1",
    "transaction/1",
    "export",
  ])
    assert.equal((await call(route)).status, 401);
  assert.equal((await call("save", {})).status, 401);
  assert.equal((await call("login", login, "https://bad.test")).status, 403);
  assert.equal(
    (await call("login", { ...login, email: "other@example.test" })).status,
    401,
  );
  const auth = await call("login", login);
  assert.equal(auth.status, 200);
  const header = auth.headers.get("set-cookie")!;
  assert.match(header, /HttpOnly/);
  assert.match(header, /Secure/);
  cookie = header.split(";")[0];
  assert.equal((await (await call("status")).json()).active, true);
  const save = (command: object, key: string = randomUUID(), opts = {}) =>
    call("save", { command, key, ...opts });
  const ok = async (command: object, key?: string, opts = {}) => {
    const response = await save(command, key, opts);
    const data = await response.json();
    assert.equal(response.status, 200, data.code);
    return data;
  };
  const date = "2025-01-01";
  const wallet = { action: "wallet", name: "Uji", opening: 1000000 };
  await ok(wallet, undefined, { preview: true });
  const first = await ok(wallet);
  assert.equal(first.categories[0].id, 1);
  const id = first.primary;
  const goal = (
    await ok({ action: "goal.create", amount: 600000, name: "Target" })
  ).result.id;
  await ok({
    action: "reserve.allocate",
    plan: goal,
    expectedVersion: 1,
    amount: 200000,
    wallet: id,
  });
  const create = {
    action: "obligation.create",
    amount: 150000,
    kind: "debt",
    date,
    first: date,
    periods: 1,
    interest: 0,
    fee: 0,
    mode: "existing",
    name: "Uji",
  };
  const preview = await ok(create, undefined, { preview: true });
  assert.equal(preview.planning.debt, 0);
  assert.equal(preview.result.preview.free, 650000);
  const bill = await ok(create, undefined, { expectedSeq: preview.result.seq });
  const plan = bill.result.id,
    due = bill.planning.plans[0].dues[0].id;
  await ok({
    action: "reserve.allocate",
    plan,
    due,
    wallet: id,
    amount: 100000,
    expectedVersion: 1,
  });
  const pay = {
    action: "payment.record",
    plan,
    due,
    expectedVersion: 2,
    amount: 150000,
    wallet: id,
    date,
  };
  const key = randomUUID();
  const paid = await ok(pay, key);
  assert.equal(paid.planning.free, 650000);
  assert.equal(paid.total, 850000);
  assert.equal((await ok(pay, key)).result.replay, true);
  assert.equal((await save(pay)).status, 409);
  assert.equal((await save({ ...pay, amount: 1 }, key)).status, 409);
  const undo = await ok({
    action: "payment.void",
    plan,
    payment: paid.result.seq,
    reason: "Uji",
    expectedVersion: 3,
  });
  assert.deepEqual(
    [undo.total, undo.planning.reserved, undo.planning.free],
    [1000000, 100000, 650000],
  );
  const cmd = {
    action: "create",
    kind: "expense",
    wallet: id,
    amount: 800000,
    description: "Uji",
    date,
    category: 1,
  };
  assert.equal((await save(cmd)).status, 422);
  const cash = (await ok({ ...wallet, name: "B", opening: 100 })).result.id;
  const debit = { ...cmd, wallet: cash, amount: 101 },
    k = randomUUID();
  const warning = await (await save(debit, k)).json();
  assert.equal(warning.code, "NEGATIVE_BALANCE");
  const result = await ok(debit, k, { proof: warning.details.token });
  assert.equal(result.total, 999999);
  const tx = result.result.id;
  await ok({ ...debit, action: "edit", id: tx, version: 1, amount: 50 });
  await ok({ action: "void", id: tx, version: 2 });
  assert.equal((await (await call("transaction/" + tx)).json()).voided, true);
  assert.equal((await call("export")).status, 200);
  assert.equal((await call("logout", {})).status, 200);
  assert.equal((await call("state")).status, 401);
});
