import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { url, serveTest } from "./tests/local.mjs";
const instance = await serveTest();
let browser;
try {
  await instance.conflict();
  console.log("T02 OK");
  browser = await chromium.launch({ channel: "msedge", headless: true });
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.name));
  p.on("dialog", (d) => d.accept());
  for (let n = 0; n < 40; n++) {
    try {
      await fetch(url + "/api/status");
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  await p.goto(url);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, value) => p.locator('[name="' + name + '"]').fill(value);
  const has = (t) => p.getByText(t, { exact: true }).first().waitFor();
  await has("Buat kata sandi");
  assert.equal((await fetch(url + "/api/state")).status, 401);
  await fill("password", "testing-one-123");
  await fill("repeat", "testing-one-123");
  await click("Mulai sekarang");
  await click("Tambah wallet");
  await fill("name", "Cash");
  await fill("opening", "500000");
  await click("Simpan");
  await has("Rp500.000");
  await click("Catat");
  await p.locator('[name="category"]').selectOption("4");
  await fill("description", "Nasi goreng");
  assert.equal(await p.locator('[name="category"]').inputValue(), "4");
  await fill("amount", "10000");
  await click("Simpan");
  await has("Rp490.000");
  await p.getByRole("button", { name: /Nasi goreng/ }).click();
  await fill("amount", "12000");
  await click("Simpan");
  await has("Rp488.000");
  await p.setViewportSize({ width: 360, height: 780 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("Transaksi");
  const file = p.waitForEvent("download");
  await click("CSV");
  console.log((await file).suggestedFilename());
  await p.getByRole("button", { name: /Nasi goreng/ }).click();
  await click("Batalkan transaksi");
  await has("0 transaksi");
  await click("Beranda");
  await has("Rp500.000");
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          [...document.querySelectorAll("dialog,button,input,select")]
            .filter((x) => x.getBoundingClientRect().width)
            .every(
              (x) =>
                x.getBoundingClientRect().right <= innerWidth + 1 &&
                x.getBoundingClientRect().left >= -1,
            ),
      ),
    );
  const submit = async () => {
    await click("Tinjau");
    await click("Konfirmasi");
    await p.locator("dialog").waitFor({ state: "detached" });
  };
  await click("Catat");
  await p.keyboard.press("Escape");
  assert.equal(
    await p.evaluate(() => document.activeElement.innerText.trim()),
    "Catat",
  );
  await click("Rencana");
  await click("Tambah");
  await fill("name", "Target A");
  await fill("amount", "600000");
  await fit();
  await submit();
  await click("Sisihkan");
  await fill("amount", "300000");
  await submit();
  await p
    .getByText(/50% · Terkumpul/)
    .first()
    .waitFor();
  await click("Lepas dana");
  await fill("amount", "100000");
  await submit();
  await click("Gunakan dana");
  await fill("amount", "50000");
  await submit();
  await p
    .getByText(/Terkumpul Rp150.000/)
    .first()
    .waitFor();
  await click("Batalkan belanja");
  await fill("reason", "Uji balik");
  await submit();
  await p
    .getByText(/Terkumpul Rp200.000/)
    .first()
    .waitFor();
  await click("Ubah target");
  await fill("amount", "650000");
  await submit();
  await click("Gunakan dana");
  await fill("amount", "50000");
  await submit();
  await click("Beranda");
  await click("Rencana");
  await click("Utang");
  await click("Tambah");
  await fill("name", "Uji angsuran");
  await fill("amount", "520000");
  await fill("interest", "24000");
  await fill("periods", "4");
  await submit();
  await click("Sisihkan");
  await fill("amount", "100000");
  await submit();
  await click("Catat pembayaran");
  await fill("amount", "36000");
  await click("Tinjau");
  await p.getByText(/Pembayaran Rp36.000 · Pokok Rp30.000/).waitFor();
  await click("Konfirmasi");
  await click("Batalkan pembayaran");
  await fill("reason", "Koreksi");
  await submit();
  await p
    .getByText(/Dibatalkan · Koreksi/)
    .first()
    .waitFor();
  await fit();
  await click("Rencana");
  await click("Cicilan");
  await p
    .getByText(/4 tagihan terbuka/)
    .first()
    .waitFor();
  await click("Piutang");
  await click("Tambah");
  await fill("name", "Uji piutang");
  await fill("amount", "200000");
  await fill("interest", "5000");
  await p.getByLabel("Metode").selectOption("cash");
  await submit();
  await click("Catat pembayaran");
  await fill("amount", "85000");
  await p.getByLabel("Pembagian").selectOption("1");
  await fill("principal", "80000");
  await fill("interest", "5000");
  await submit();
  await p
    .getByText(/Pokok tersisa Rp120.000/)
    .first()
    .waitFor();
  await click("Beranda");
  await has("Rp335.000");
  for (const width of [360, 768, 1280, 640]) {
    await p.setViewportSize({ width, height: 800 });
    await fit();
  }
  await click("Sembunyikan nominal");
  assert.doesNotMatch(await p.locator("body").innerText(), /Rp[0-9]/);
  await click("Tampilkan nominal");
  await click("Transaksi");
  const search = p.getByPlaceholder("Cari transaksi…");
  await search.fill("Target");
  await has("1 transaksi");
  await p
    .getByRole("button", { name: /Target A/ })
    .first()
    .click();
  await click("Transaksi");
  assert.equal(await search.inputValue(), "Target");
  await search.fill("kosong");
  await has("0 transaksi");
  await fit();
  let release;
  const delayed = new Promise((resolve) => (release = resolve));
  let intercepted;
  const hit = new Promise((resolve) => (intercepted = resolve));
  await p.route("**/api/state?**", async (route) => {
    if (route.request().url().includes("q=lama")) {
      const res = await route.fetch();
      intercepted();
      await delayed;
      await route.fulfill({ response: res });
    } else await route.continue();
  });
  await search.fill("lama");
  await hit;
  await search.fill("Target");
  await has("1 transaksi");
  release();
  await p.waitForTimeout(300);
  await has("1 transaksi");
  await p.route("**/api/state?**", (route) => route.abort());
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await p.getByText(/Data kedaluwarsa/).waitFor();
  await has("1 transaksi");
  await p.unroute("**/api/state?**");
  await click("Rencana");
  await click("Tabungan");
  await click("Tambah");
  await fill("name", "Arsip");
  await fill("amount", "10000");
  await submit();
  await click("Arsipkan");
  await submit();
  await p.getByText(/Tabungan · Diarsipkan/).waitFor();
  await click("Rencana");
  await click("Cicilan");
  await click("Tambah");
  await fill("name", "Khusus");
  await fill("amount", "1000");
  await p.getByLabel("Jadwal").selectOption("1");
  await fill("0principal", "400");
  await fill("1principal", "600");
  await submit();
  await click("Ubah rincian");
  await fill("name", "Jadwal koreksi");
  await submit();
  await has("Jadwal koreksi");
  await click("Batalkan kewajiban");
  await fill("reason", "Uji");
  await submit();
  await p
    .getByText(/Utang · Dibatalkan/)
    .first()
    .waitFor();
  await click("Lainnya");
  await click("Wallet");
  await click("Tambah");
  await fill("name", "Saldo panjang");
  await fill("opening", "99999999999999");
  await click("Simpan");
  await has("Rp99.999.999.999.999");
  await click("Beranda");
  await has("Rp100.000.000.334.999");
  for (const width of [360, 768, 1280]) {
    await p.setViewportSize({ width, height: 860 });
    await fit();
  }
  await p.evaluate(() => (document.documentElement.style.zoom = "2"));
  await fit();
  await click("Catat");
  await fit();
  await p.keyboard.press("Escape");
  await p.evaluate(() => (document.documentElement.style.zoom = "1"));
  await click("Keluar");
  await has("Selamat datang kembali");
  await fill("password", "testing-one-123");
  await click("Masuk");
  await has("Rp100.000.000.334.999");
  await p.context().clearCookies();
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await has("Selamat datang kembali");
  assert.deepEqual(errors, []);
  console.log("Browser OK");
} finally {
  await browser?.close();
  await instance.stop();
}
