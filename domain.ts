import { z } from "zod";
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(now);
export class Problem extends Error {
  constructor(
    message: string,
    readonly code = "VALIDATION",
    readonly details?: unknown,
  ) {
    super(message);
  }
}
export function check(ok: unknown, msg: string, code?: string): asserts ok {
  if (!ok) throw new Problem(msg, code);
}
const name = z.string().trim().min(1).max(80);
const id = z.number().int().positive();
const amount = z.number().int().positive().max(1e14);
const tx = z.strictObject({
  kind: z.enum(["expense", "income", "transfer"]),
  amount,
  wallet: id,
  to: id.optional(),
  category: id.optional(),
  date: z.iso.date(),
  description: name,
  confirm: z.boolean().optional(),
});
const zero = z.number().int().min(0).max(1e14);
const parts = { principal: zero, interest: zero, fee: zero };
const line = z.strictObject({ ...parts, date: z.iso.date() });
const schedule = z.array(line).min(1).max(120);
const meta = { name, note: z.string().trim().max(300).default("") };
const target = { ...meta, amount, deadline: z.iso.date().optional() };
const ref = { plan: id, expectedVersion: id };
const reserve = { ...ref, due: id.optional(), wallet: id, amount };
export const commands = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("goal.create"), ...target }),
  z.strictObject({ action: z.literal("goal.update"), ...ref, ...target }),
  z.strictObject({ action: z.literal("goal.archive"), ...ref }),
  z.strictObject({
    action: z.enum(["reserve.allocate", "reserve.release"]),
    ...reserve,
  }),
  z.strictObject({
    action: z.literal("goal.reverse"),
    ...ref,
    transaction: id,
    reason: name,
  }),
  z.strictObject({
    action: z.literal("goal.spend"),
    ...ref,
    wallet: id,
    amount,
    date: z.iso.date(),
    category: id,
  }),
  z.strictObject({
    action: z.literal("obligation.create"),
    ...meta,
    kind: z.enum(["debt", "credit"]),
    date: z.iso.date(),
    mode: z.enum(["existing", "cash"]),
    wallet: id.optional(),
    amount,
    first: z.iso.date(),
    periods: id.max(120),
    interest: zero,
    fee: zero,
    schedule: schedule.optional(),
  }),
  z.strictObject({
    action: z.literal("obligation.update"),
    ...ref,
    ...meta,
    schedule: schedule.optional(),
  }),
  z.strictObject({
    action: z.literal("obligation.cancel"),
    ...ref,
    reason: name,
  }),
  z.strictObject({
    action: z.literal("payment.record"),
    ...ref,
    due: id,
    wallet: id,
    amount,
    date: z.iso.date(),
    parts: z.strictObject(parts).optional(),
  }),
  z.strictObject({
    action: z.literal("payment.void"),
    ...ref,
    payment: id,
    reason: name,
  }),
  tx.extend({ action: z.literal("create") }),
  tx.extend({ action: z.literal("edit"), id, version: id }),
  z.strictObject({
    action: z.literal("void"),
    id,
    version: id,
    confirm: z.boolean().optional(),
  }),
  z.strictObject({
    action: z.literal("wallet"),
    name,
    opening: amount.or(z.literal(0)),
  }),
  z.strictObject({ action: z.literal("default"), id }),
  z.strictObject({
    action: z.literal("category"),
    name,
    keywords: z.string().trim().max(200),
  }),
  z.strictObject({
    action: z.literal("rules"),
    id,
    keywords: z.string().trim().max(200),
  }),
]);
export type Command = z.infer<typeof commands>;
export type Wallet = { id: number; name: string; balance: number };
export type Category = { id: number; name: string; keywords: string };
export type Item = {
  id: number;
  version: number;
  kind: "income" | "expense" | "transfer";
  date: string;
  description: string;
  amount: number;
  wallet: number;
  source?: number;
  principal?: number;
  interest?: number;
  fee?: number;
  to?: number;
  category?: number;
};
export type State = {
  wallets: Wallet[];
  categories: Category[];
  items: Item[];
  primary: number;
  today: string;
};
export function parse(text: string, s: State) {
  const error = "Kirim satu nominal yang jelas, misalnya “Nasi goreng 10k”.";
  check(s.primary, "Buat wallet di dashboard terlebih dahulu.");
  const m = text
    .trim()
    .match(/^([^\d]+?)\s+(?:rp\s*)?(\d+(?:[.,]\d+)*)\s*(k|rb|ribu|jt|juta)?$/i);
  check(m && !/[+\-]$/.test(m[1]), error);
  const [, desc, n, u] = m;
  check(
    u ? /^\d+([.,]\d{1,2})?$/.test(n) : /^\d{1,3}(\.\d{3})+$|^\d+$/.test(n),
    error,
  );
  const [whole, frac = ""] = n.split(/[.,]/);
  const value = u
    ? (Number(whole + frac) * (/^j/i.test(u) ? 1e6 : 1000)) / 10 ** frac.length
    : Number(n.replaceAll(".", ""));
  check(amount.safeParse(value).success, error);
  const lower = desc.toLowerCase();
  check(
    !/\b(transfer|pindah|kemarin|besok|refund|utang)\b/.test(lower),
    "Gunakan form web untuk transaksi khusus.",
  );
  const match = suggest(lower, s.categories);
  check(match, "Pilih kategori secara manual di web.");
  return {
    action: "create" as const,
    kind: /\b(masuk|gaji|bonus|pendapatan)\b/.test(lower)
      ? "income"
      : "expense",
    description: desc.trim(),
    amount: value,
    category: Number(match),
    wallet: s.primary,
    date: s.today,
  };
}

export function safe(n: number) {
  check(Number.isSafeInteger(n), "Angka di luar batas aman.");
  return n;
}
export function sum(values: number[]) {
  return values.reduce((a, v) => safe(a + v), 0);
}
export function suggest(text: string, categories: Category[]) {
  const hits = categories
    .flatMap((c) =>
      c.keywords
        .toLowerCase()
        .split(",")
        .map((x) => x.trim())
        .filter((x) => x && text.toLowerCase().includes(x))
        .map((x) => ({ id: c.id, len: x.length })),
    )
    .sort((a, b) => b.len - a.len);
  return hits.some((x) => x.len === hits[0].len && x.id !== hits[0].id)
    ? ""
    : String(hits[0]?.id || 1);
}

export type PlanCommand = Extract<Command, { action: `${string}.${string}` }>;
export type Parts = { principal: number; interest: number; fee: number };
export const components = ["principal", "interest", "fee"] as const;
export const value = (p: Parts) => sum(components.map((k) => p[k]));
export function monthDate(date: string, offset: number, end = false) {
  const [y, m, d] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + offset, 0));
  check(y >= 100 && last.getUTCFullYear() <= 9999, "Tanggal di luar batas");
  if (!end) last.setUTCDate(Math.min(d, last.getUTCDate()));
  return last.toISOString().slice(0, 10);
}
export function generate(d: Extract<Command, { action: "obligation.create" }>) {
  const split = (x: number, i: number) =>
    Math.floor(x / d.periods) + (i === d.periods - 1 ? x % d.periods : 0);
  const rows =
    d.schedule ??
    Array.from({ length: d.periods }, (_, i) => ({
      date: monthDate(d.first, i),
      principal: split(d.amount, i),
      interest: split(d.interest, i),
      fee: split(d.fee, i),
    }));
  check(
    rows.length === d.periods &&
      rows[0].date === d.first &&
      (!d.fee || d.kind === "debt"),
    "Periksa jadwal dan biaya.",
  );
  validateSchedule(
    rows,
    { principal: d.amount, interest: d.interest, fee: d.fee },
    d.date,
  );
  return rows;
}
export function validateSchedule(
  rows: (Parts & { date: string })[],
  total: Parts,
  date: string,
) {
  check(
    rows.every(
      (r, i) =>
        r.date >= date && (!i || r.date >= rows[i - 1].date) && value(r) > 0,
    ) && components.every((k) => sum(rows.map((r) => r[k])) === total[k]),
    "Tanggal atau total komponen tidak sesuai.",
  );
}
export function splitPayment(amount: number, left: Parts, manual?: Parts) {
  const fee = Math.min(left.fee, amount),
    interest = Math.min(left.interest, amount - fee);
  const p = manual ?? { fee, interest, principal: amount - fee - interest };
  check(
    value(p) === amount &&
      components.every((k) => p[k] >= 0 && p[k] <= left[k]),
    "Pembayaran melebihi sisa atau komponen tidak cocok.",
    "OVERPAYMENT",
  );
  return p;
}
