import test from "node:test";
import assert from "node:assert/strict";
import { ledger, parse } from "./ledger.ts";
function fixture() {
  const l = ledger(":memory:");
  l.write({ action: "wallet", name: "Cash", opening: 500000 }, "1");
  l.write({ action: "wallet", name: "Bank", opening: 100000 }, "2");
  return l;
}
test("Parser IDR dan klarifikasi", () => {
  const s = fixture().state();
  for (const [a, b] of Object.entries({
    "10k": 10000,
    "10rb": 10000,
    "10 ribu": 10000,
    "10.000": 10000,
    "1,5jt": 1500000,
    "1.5jt": 1500000,
    "2 juta": 2000000,
    "Rp25.000": 25000,
  }))
    assert.equal(parse("Nasi " + a, s).amount, b);
  for (const a of [
    "Nasi 10 atau 15 ribu",
    "Buku 0",
    "Kopi -100",
    "Beli 1.000k",
  ])
    assert.throws(() => parse(a, s));
  assert.equal(parse("Uang bulanan masuk 2.5jt", s).kind, "income");
});
test("Replay, koreksi, versi usang, pembatalan", () => {
  const l = fixture(),
    d = parse("Nasi goreng sarapan 10k", l.state());
  l.write(d, "a");
  l.write(d, "a");
  assert.equal(l.state().items.length, 1);
  const t = l.state().items[0];
  assert.equal(t.category, 2);
  l.write({ ...t, action: "edit", amount: 12000 }, "b");
  assert.equal(l.state().wallets[0].balance, 488000);
  assert.throws(() =>
    l.write({ id: t.id, version: t.version, action: "void" }, "c"),
  );
  l.write({ id: t.id, version: 2, action: "void" }, "c");
  assert.equal(l.state().wallets[0].balance, 500000);
});
test("Transfer atomik dan rollback", () => {
  const l = fixture(),
    d = { ...parse("Contoh 50k", l.state()), kind: "transfer", to: 2 };
  l.write(d, "t");
  assert.deepEqual(
    l.state().wallets.map((w) => w.balance),
    [450000, 150000],
  );
  assert.throws(() => l.write({ ...d, to: 1 }, "x"));
  assert.throws(() => l.write({ ...d, amount: 999999 }, "y"));
  l.db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON entry WHEN NEW.delta>0 BEGIN SELECT RAISE(ABORT,'fail'); END",
  );
  assert.throws(() => l.write(d, "z"));
  assert.deepEqual(
    l.state().wallets.map((w) => w.balance),
    [450000, 150000],
  );
  assert.equal(l.state().items.length, 1);
});
