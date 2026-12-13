import { dir, env, url, serveTest } from "./tests/local.mjs";
import { join } from "node:path";
import { cpus, platform, totalmem } from "node:os";
import { chromium } from "playwright-core";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import "tsx";
const { ledger, today } = await import("./ledger.ts");
const l = ledger(join(dir, "finance.sqlite"));
l.write({ action: "wallet", name: "Uji", opening: 500000 }, "1");
const a = l.db.prepare(
  "INSERT INTO audit(seq,request,actor,command) VALUES(?,?,'fixture','{}')",
);
const r = l.db.prepare("INSERT INTO revision VALUES(?,1,?,?)");
const e = l.db.prepare("INSERT INTO entry VALUES(?,1,1,?)");
const date = today();
l.db.exec("BEGIN");
for (let id = 2; id <= 50001; id++) {
  const delta = id % 2 ? 1 : -1;
  a.run(id, String(id));
  r.run(
    id,
    id,
    JSON.stringify({
      id,
      version: 1,
      kind: delta > 0 ? "income" : "expense",
      amount: 1,
      description: "Uji",
      wallet: 1,
      category: 1,
      date,
    }),
  );
  e.run(id, delta);
}
l.db.exec("COMMIT");
l.db.close();
const instance = await serveTest();
let browser;
try {
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const p = await browser.newPage();
  await p.goto(url);
  const password = randomUUID();
  await p.fill("[name=password]", password);
  await p.fill("[name=repeat]", password);
  console.log(
    cpus()[0].model,
    cpus().length,
    Math.round(totalmem() / 2 ** 30),
    platform(),
    process.version,
  );
  const first = performance.now();
  await p.getByRole("button", { name: "Mulai sekarang" }).click();
  await p.getByText("Rp500.000", { exact: true }).first().waitFor();
  console.log(
    "First login + dashboard ms",
    Math.round(performance.now() - first),
  );
  const dashboard = [],
    api = [];
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    await p.reload();
    await p.getByText("Rp500.000", { exact: true }).first().waitFor();
    dashboard.push(performance.now() - start);
  }
  for (let i = 0; i < 40; i++) {
    const start = performance.now();
    const res = await p.request.get(url + "/api/state?q=Uji&page=" + i);
    assert.equal((await res.json()).count, 50000);
    api.push(performance.now() - start);
  }
  const writes = [];
  for (let i = 0; i < 20; i++) {
    const start = performance.now();
    const res = await p.request.post(url + "/api/save", {
      headers: { origin: url },
      data: {
        key: randomUUID(),
        command: {
          action: "create",
          kind: "income",
          amount: 1,
          description: "Uji",
          category: 1,
          wallet: 1,
          date,
        },
      },
    });
    const body = await res.json();
    assert.equal(body.total, 500001 + i);
    assert.equal(body.count, 50001 + i);
    writes.push(performance.now() - start);
  }
  for (const samples of [dashboard, api, writes])
    console.log(
      "n, p95 ms",
      samples.length,
      Math.round(
        samples.sort((a, b) => a - b)[Math.ceil(0.95 * samples.length) - 1],
      ),
    );
  await browser.close();
  browser = undefined;
  for (const mode of ["backup", "simulate", "apply"]) {
    const output = execFileSync(process.execPath, ["backup.mjs", mode], {
      env,
      stdio: "pipe",
      encoding: "utf8",
    });
    if (mode === "backup") {
      const path = output.trim().split("terverifikasi ")[1];
      execFileSync(
        process.execPath,
        ["backup.mjs", "restore", path, join(dir, "restored")],
        { env, stdio: "pipe" },
      );
      console.log("restore OK");
    }
    console.log(mode, "OK");
  }
} finally {
  await browser?.close();
  await instance.stop();
}
