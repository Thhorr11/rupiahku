import "tsx";
import { chromium } from "playwright-core";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const { cloudApp } = await import("../cloud/app.ts");
const { dispatch } = await import("../cloud/dispatch.ts");
const pg = new PGlite();
const owner = randomUUID(),
  secret = randomUUID(),
  password = randomUUID();
const host = "rupiahku.example.test",
  origin = "https://" + host;
const db = (work) =>
  pg.transaction(async (tx) => {
    await tx.exec("set local search_path=rupiahku,pg_catalog");
    return work(async (sql, args) => (await tx.query(sql, args)).rows);
  });
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  await pg.exec("create role anon;create role authenticated;");
  await pg.exec(readFileSync("supabase/001_rupiahku.sql", "utf8"));
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.route("**/*", async (route) => {
    const r = route.request(),
      url = new URL(r.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname.startsWith("/api/")) {
      url.searchParams.set("endpoint", url.pathname.slice(5));
      url.searchParams.set("path", url.pathname.slice(5));
      url.pathname = "/api/handler";
      const request = new Request(url, {
        method: r.method(),
        headers: { ...(await r.allHeaders()), host },
        body: r.postData(),
      });
      const app = cloudApp({
        owner,
        secret,
        db,
        authenticate: async (email, p) =>
          email === "user@example.test" && p === password ? owner : undefined,
      });
      const result = await app.fetch(dispatch(request));
      return route.fulfill({
        status: result.status,
        headers: Object.fromEntries(result.headers),
        body: await result.text(),
      });
    }
    if (url.pathname === "/") return route.fulfill({ path: "dist/index.html" });
    if (/^\/assets\/index-[\w-]+\.(js|css)$/.test(url.pathname))
      return route.fulfill({ path: "dist" + url.pathname });
    return route.abort();
  });
  await page.goto(origin);
  const fill = (name, value) =>
    page.locator('[name="' + name + '"]').fill(value);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await fill("email", "user@example.test");
  await fill("password", password);
  await click("Masuk");
  await click("Tambah wallet");
  await fill("name", "Sintetis");
  await fill("opening", "1000000");
  await click("Simpan");
  await page.getByText("Rp1.000.000", { exact: true }).first().waitFor();
  await click("Rencana");
  await click("Tambah");
  await fill("name", "Uji");
  await fill("amount", "600000");
  await click("Tinjau");
  await click("Konfirmasi");
  await click("Sisihkan");
  await fill("amount", "300000");
  await click("Tinjau");
  await click("Konfirmasi");
  await page
    .getByText(/50% · Terkumpul/)
    .first()
    .waitFor();
  await page.reload();
  await page.getByText("Rp700.000", { exact: true }).first().waitFor();
  await click("Keluar");
  await page.locator("[name=email]").waitFor();
  assert.deepEqual(errors, []);
  console.log("Cloud browser OK · isolated PostgreSQL, mock Auth, 360 px");
} finally {
  await browser.close();
  await pg.close();
}
