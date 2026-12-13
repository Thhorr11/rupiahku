import { ledger, parse, Problem } from "./ledger.ts";
export function startTelegram(store: ReturnType<typeof ledger>) {
  const token = process.env.TELEGRAM_BOT_TOKEN,
    owner = process.env.OWNER_TELEGRAM_ID;
  async function telegram(method: string, body: object) {
    const r = await fetch(
      "https://api.telegram.org/bot" + token + "/" + method,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(35000),
      },
    );
    if (!r.ok) throw new Error("Telegram tidak tersedia");
    return (await r.json()).result;
  }
  async function poll() {
    const rp = (x: number) => "Rp" + x.toLocaleString("id-ID");
    while (true) {
      try {
        const updates = await telegram("getUpdates", {
          offset: Number(store.get("offset") || 0),
          timeout: 25,
          allowed_updates: ["message"],
        });
        for (const u of updates) {
          const m = u.message;
          if (
            m?.chat?.type === "private" &&
            String(m.from.id) === owner &&
            String(m.chat.id) === owner &&
            typeof m.text === "string"
          ) {
            let reply = "";
            const key = "tg:" + token!.split(":")[0] + ":" + u.update_id;
            try {
              const s = store.state(0);
              if (m.text === "/saldo")
                reply =
                  s.wallets
                    .map((w) => w.name + " · " + rp(w.balance))
                    .join("\n") +
                  "\nTotal " +
                  rp(s.wallets.reduce((n, w) => n + w.balance, 0));
              else if (m.text.startsWith("/"))
                reply =
                  "Kirim “Nasi goreng 10k” atau “Gaji masuk 2.5jt”. Gunakan /saldo. Edit dan batalkan di web.";
              else if (
                store.db
                  .prepare("SELECT seq FROM audit WHERE request=?")
                  .get(key)
              )
                reply = "Sudah tercatat. Cek riwayat.";
              else {
                const d = parse(m.text, s);
                store.write(d, key, "telegram");
                reply =
                  "Tercatat · " +
                  d.description +
                  " · " +
                  rp(d.amount) +
                  " · " +
                  s.wallets.find((w) => w.id === d.wallet)?.name +
                  " · " +
                  s.categories.find((c) => c.id === d.category)?.name;
              }
            } catch (e) {
              reply =
                e instanceof Problem
                  ? e.message + " Belum dicatat."
                  : "Periksa riwayat sebelum mencoba lagi.";
            }
            await telegram("sendMessage", { chat_id: owner, text: reply });
          }
          store.set("offset", String(u.update_id + 1));
        }
      } catch {
        console.warn("Telegram gagal. Mencoba kembali.");
        await new Promise((r) => setTimeout(r, 15000));
      }
    }
  }
  if (token && owner) void poll();
}
