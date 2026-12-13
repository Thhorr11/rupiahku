import { z } from "zod";
import { safe, sum, type State, type Item } from "./domain.ts";
export const filters = z.strictObject({
  month: z
    .union([z.literal(""), z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)])
    .optional(),
  q: z.string().max(100).optional(),
  wallet: z.string().regex(/^\d*$/).optional(),
  category: z.string().regex(/^\d*$/).optional(),
  kind: z.enum(["", "expense", "income", "transfer", "financing"]).optional(),
  page: z.coerce.number().int().min(0).max(1000000).default(0),
  through: z.iso.date().optional(),
});
export type Filter = z.infer<typeof filters>;
export function report(s: State, f: Filter, all = false) {
  const days = new Map<string, { i: number; e: number; date: string }>(),
    cats = new Map<number, number>();
  let income = 0,
    expense = 0,
    inflow = 0,
    outflow = 0,
    count = 0;
  const items: Item[] = [];
  for (const t of s.items) {
    if (f.month && !t.date.startsWith(f.month)) continue;
    const principal = t.principal ?? 0,
      ordinary = t.amount - principal;
    const d = days.get(t.date) ?? { date: t.date, i: 0, e: 0 };
    if (t.kind === "income") {
      income = safe(income + ordinary);
      d.i += ordinary;
      inflow = safe(inflow + principal);
    }
    if (t.kind === "expense") {
      expense = safe(expense + ordinary);
      d.e += ordinary;
      outflow = safe(outflow + principal);
      cats.set(t.category!, (cats.get(t.category!) || 0) + ordinary);
    }
    if (d.i || d.e) days.set(t.date, d);
    if (
      (f.q && !t.description.toLowerCase().includes(f.q.toLowerCase())) ||
      (f.wallet && ![t.wallet, t.to].includes(+f.wallet)) ||
      (f.category && t.category !== +f.category) ||
      (f.kind &&
        (f.kind === "financing" ? !principal : t.kind !== f.kind || !ordinary))
    )
      continue;
    if (all || Math.floor(count / 25) === f.page) items.push(t);
    count++;
  }
  const byCat = s.categories
    .map((c) => ({ ...c, value: cats.get(c.id) || 0 }))
    .filter((c) => c.value)
    .sort((a, b) => b.value - a.value);
  return {
    ...s,
    items,
    count,
    income,
    expense,
    inflow,
    outflow,
    net: sum([income, -expense, inflow, -outflow]),
    total: sum(s.wallets.map((w) => w.balance)),
    days: Array.from(days.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    byCat,
  };
}
export function csv(s: State) {
  const quote = (v: string | number) =>
    '"' +
    String(v)
      .replace(/^[\s"\u0000-\u001f]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const rows = [
    [
      "ID",
      "Tanggal",
      "Jenis",
      "Nominal IDR",
      "Wallet",
      "Tujuan",
      "Kategori",
      "Deskripsi",
      "ID sumber",
      "Komponen",
    ],
  ];
  for (const t of s.items) {
    const parts: [string, number][] =
      t.principal !== undefined
        ? [
            ["Pokok", t.principal],
            ["Bunga", t.interest || 0],
            ["Biaya", t.fee || 0],
          ]
        : [["Biasa", t.amount]];
    for (const [part, value] of parts)
      if (value)
        rows.push([
          String(t.id),
          t.date,
          part === "Pokok" ? "financing-" + t.kind : t.kind,
          String(value),
          s.wallets.find((w) => w.id === t.wallet)!.name,
          s.wallets.find((w) => w.id === t.to)?.name || "",
          s.categories.find((c) => c.id === t.category)?.name || "",
          t.description,
          String(t.source || ""),
          part,
        ]);
  }
  return "\uFEFF" + rows.map((row) => row.map(quote).join(",")).join("\r\n");
}
