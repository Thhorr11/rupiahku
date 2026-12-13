import { serve } from "@hono/node-server";
import { mkdirSync } from "node:fs";
import { port, dir } from "./config.ts";
import { ledger, Problem } from "./ledger.ts";
import { routes } from "./routes.ts";
import { startTelegram } from "./telegram.ts";
try {
  mkdirSync(dir, { recursive: true });
  const store = ledger(dir + "/finance.sqlite");
  const app = routes(store, port);
  const server = serve(
    { fetch: app.fetch, hostname: "127.0.0.1", port },
    () => {
      console.log("Rupiahku http://127.0.0.1:" + port);
      if (process.env.TELEGRAM_ENABLED === "1") startTelegram(store);
    },
  );
  server.on("error", () => {
    console.error(
      "Tidak dapat membuka port " +
        port +
        ". Periksa server yang berjalan atau gunakan $env:PORT lain.",
    );
    store.db.close();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(
    error instanceof Problem
      ? error.message
      : "Server gagal dimulai. Periksa PORT dan DATA_DIR.",
  );
  process.exitCode = 1;
}
