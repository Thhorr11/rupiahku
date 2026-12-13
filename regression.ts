import test from "node:test";
import assert from "node:assert/strict";
import { ledger, parse, today } from "./ledger.ts";
test("T04 WIB, seri, transfer", () => {
  assert.equal(today(new Date("2026-01-01T16:59:00Z")), "2026-01-01");
  assert.equal(today(new Date("2026-01-01T17:00:00Z")), "2026-01-02");
  const l = ledger(":memory:");
  l.write({ action: "wallet", name: "A", opening: 100 }, "a");
  l.write({ action: "category", name: "B", keywords: "nasi" }, "b");
  assert.throws(() => parse("nasi 10", l.state()));
  assert.throws(() =>
    l.write({ ...parse("abc 10", l.state()), kind: "transfer", to: 1 }, "x"),
  );
});
test("T03 flag saja dan kolom asing ditolak", () => {
  const l = ledger(":memory:");
  l.write({ action: "wallet", name: "A", opening: 100 }, "a");
  const d = parse("uji 200", l.state());
  assert.throws(() => l.write({ ...d, confirm: true }, "x"));
  assert.throws(() => l.write({ ...d, amount: 1, extra: true }, "y"));
});

import { routes } from "./routes.ts";
import { randomUUID } from "node:crypto";
test("T01 T03 T06 T07 keamanan, replay, ekspor", async () => {
  const l = ledger(":memory:");
  let clock = Date.now();
  const app = routes(l, 49277, () => clock);
  let cookie = "";
  const host = "127.0.0.1:49277",
    origin = "http://" + host;
  const call = (path: string, body?: unknown, o = origin) =>
    app.request(origin + path, {
      method: body ? "POST" : "GET",
      headers: { host, origin: o, cookie, "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  for (const path of ["state", "export", "planning"])
    assert.equal((await call("/api/" + path)).status, 401);
  for (const path of ["save", "login", "logout"])
    assert.equal(
      (await call("/api/" + path, {}, "https://invalid.example")).status,
      403,
    );
  for (const path of [
    "/.env",
    "/ledger.ts",
    "/data/finance.sqlite",
    "/backups/copy.sqlite",
  ])
    assert.equal((await call(path)).status, 404);
  const login = { setup: true, password: randomUUID() };
  const setup = () => call("/api/login", login);
  const responses = await Promise.all([setup(), setup()]);
  assert.deepEqual(responses.map((x) => x.status).sort(), [200, 409]);
  cookie = responses
    .find((x) => x.ok)!
    .headers.get("set-cookie")!
    .split(";")[0];
  const save = (command: unknown, key = randomUUID(), proof?: string) =>
    call("/api/save", { key, command, proof });
  assert.equal((await call("/api/save", "{")).status, 400);
  assert.equal(
    (await save({ action: "wallet", name: "A", opening: 10 })).status,
    200,
  );
  const cmd = parse("uji 100", l.state()),
    key = randomUUID();
  const neg = await save(cmd, key);
  assert.equal(neg.status, 422);
  const first = await neg.json();
  assert.equal(first.code, "NEGATIVE_BALANCE");
  await save({ ...cmd, kind: "income", amount: 1 });
  const stale = await save(cmd, key, first.details.token);
  assert.equal(stale.status, 422);
  const proof = (await stale.json()).details.token;
  const result = (await (await save(cmd, key, proof)).json()).result;
  assert.equal(result.seq, (await (await save(cmd, key)).json()).result.seq);
  assert.equal((await save({ ...cmd, amount: 2 }, key)).status, 409);
  for (let i = 0; i < 31; i++)
    l.write(
      { ...cmd, kind: "income", description: '  "=SUM(A:A)\nbaris' },
      randomUUID(),
    );
  const pages = await Promise.all(
    [0, 1].map(
      async (page) =>
        (await (await call("/api/state?q=SUM&page=" + page)).json()).items as {
          id: number;
        }[],
    ),
  );
  assert.deepEqual(
    pages.map((x) => x.length),
    [25, 6],
  );
  assert.equal(new Set(pages.flat().map((x) => x.id)).size, 31);
  const file = await (await call("/api/export?q=SUM")).text();
  assert.equal(file.split("\r\n").length, 32);
  assert.ok(file.includes("'" + '""=SUM'));
  clock += 43200001;
  assert.equal((await call("/api/state")).status, 401);
  login.setup = false;
  cookie = (await setup()).headers.get("set-cookie")!.split(";")[0];
  await call("/api/logout", {});
  assert.equal((await call("/api/state")).status, 401);
  login.password = randomUUID();
  for (let i = 0; i < 6; i++) assert.equal((await setup()).status, 401);
  assert.equal((await setup()).status, 429);
});

import { ledger as legacy } from "./tests/legacy.ts";
import { fingerprint, maintain, restore, version } from "./migration.ts";
import { mkdtempSync, rmSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { scryptSync } from "node:crypto";
test("T18 migrasi, rollback, restore", async () => {
  const dir = mkdtempSync(join(tmpdir(), "rupiah-old-")),
    file = join(dir, "finance.sqlite");
  try {
    const old = legacy(file);
    const password = randomUUID();
    old.set(
      "owner",
      "test:" + scryptSync(password, "test", 64).toString("hex"),
    );
    old.write({ action: "wallet", name: "A", opening: 500000 }, "1");
    old.write({ action: "wallet", name: "B", opening: 100000 }, "2");
    const t = parse("nasi 10k", old.state());
    old.write(t, "3");
    old.write({ ...t, action: "edit", amount: 12000, id: 3, version: 1 }, "4");
    old.write({ ...t, kind: "transfer", to: 2 }, "5");
    old.write(t, "6");
    old.write({ action: "void", id: 6, version: 1 }, "7");
    const before = fingerprint(old.db, true);
    old.db.close();
    assert.throws(() => ledger(file));
    const blocked = join(dir, "backups");
    writeFileSync(blocked, "fixture");
    await assert.rejects(maintain(dir, "apply"));
    unlinkSync(blocked);
    await maintain(dir, "simulate");
    await assert.rejects(maintain(dir, "apply", true));
    const check = new DatabaseSync(file);
    assert.equal(version(check), 0);
    assert.equal(fingerprint(check, true), before);
    check.close();
    const backup = await maintain(dir, "apply");
    await maintain(dir, "apply");
    const restored = join(dir, "restore");
    await restore(backup, restored);
    await assert.rejects(restore(backup, restored));
    await maintain(restored, "apply");
    for (const root of [dir, restored]) {
      const l = ledger(join(root, "finance.sqlite"));
      assert.equal(fingerprint(l.db, true), before);
      assert.ok(l.write(t, "3").replay);
      assert.equal(l.db.prepare("SELECT count(*) n FROM plan").get()?.n, 0);
      const app = routes(l, 49278),
        host = "127.0.0.1:49278",
        origin = "http://" + host;
      assert.equal(
        (
          await app.request(origin + "/api/login", {
            method: "POST",
            headers: { host, origin, "content-type": "application/json" },
            body: JSON.stringify({ password, setup: false }),
          })
        ).status,
        200,
      );
      l.write(t, "new");
      assert.deepEqual(
        l.state().wallets.map((w) => w.balance),
        [468000, 110000],
      );
      l.db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("V2.1 snapshot lengkap, preview, replay dan konflik HTTP", async () => {
  const dir = mkdtempSync(join(tmpdir(), "rupiah-new-"));
  const l = ledger(join(dir, "finance.sqlite"));
  try {
    const app = routes(l, 49279),
      host = "127.0.0.1:49279",
      origin = "http://" + host;
    let cookie = "";
    const call = (path: string, body?: object) =>
      app.request(origin + "/api/" + path, {
        method: body ? "POST" : "GET",
        headers: { host, origin, cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const login = await call("login", { password: randomUUID(), setup: true });
    cookie = login.headers.get("set-cookie")!.split(";")[0];
    const save = async (
      command: object,
      key: string = randomUUID(),
      preview = false,
    ) => call("save", { key, command, preview });
    await save({ action: "wallet", name: "A", opening: 500000 });
    const date = today();
    const bill = {
      action: "obligation.create",
      name: "Utang uji",
      amount: 300000,
      kind: "debt",
      mode: "existing",
      date,
      first: date,
      periods: 2,
      interest: 2000,
      fee: 1000,
    };
    const before = fingerprint(l.db);
    const preview = await save(bill, randomUUID(), true);
    assert.equal((await preview.json()).result.preview.debt, 303000);
    assert.equal(fingerprint(l.db), before);
    const plan = (await (await save(bill)).json()).result.id;
    const due = (await (await call("planning/" + plan)).json()).dues[0].id;
    await save({
      action: "reserve.allocate",
      wallet: 1,
      amount: 30000,
      due,
      plan,
      expectedVersion: 1,
    });
    const pay = {
      action: "payment.record",
      wallet: 1,
      amount: 50000,
      due,
      plan,
      expectedVersion: 2,
      date,
      parts: { principal: 48500, fee: 500, interest: 1000 },
    };
    const key = randomUUID();
    const responses = await Promise.all([save(pay, key), save(pay)]);
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
    const id = (await (await save(pay, key)).json()).result.seq;
    const csv = await (await call("export")).text();
    assert.equal(csv.split("\r\n").length, 4);
    assert.ok(csv.includes("financing-expense") && !csv.includes('"50000"'));
    const snapshot = await maintain(dir, "backup");
    const dest = join(dir, "check");
    await restore(snapshot, dest);
    const copy = ledger(join(dest, "finance.sqlite"));
    try {
      assert.equal(fingerprint(l.db), fingerprint(copy.db));
      assert.equal(copy.write(pay, "web:" + key).seq, id);
      copy.write(
        {
          action: "payment.void",
          plan,
          payment: id,
          expectedVersion: 3,
          reason: "Uji",
        },
        "rollback",
      );
      assert.equal(copy.state().wallets[0].balance, 500000);
      assert.equal(l.state().wallets[0].balance, 450000);
    } finally {
      copy.db.close();
    }
    for (let i = 0; i < 120; i++) await save(pay, key);
    assert.equal((await save(pay, key)).status, 429);
  } finally {
    l.db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
