import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
export const dir = mkdtempSync(join(tmpdir(), "rupiah-test-"));
const socket = createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const port = socket.address().port;
export const url = "http://127.0.0.1:" + port;
socket.close();
await once(socket, "close");
export const env = {
  ...process.env,
  PORT: String(port),
  DATA_DIR: dir,
  TELEGRAM_ENABLED: "0",
  TELEGRAM_BOT_TOKEN: "",
  OWNER_TELEGRAM_ID: "",
};
function start() {
  const child = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stderr.on("data", (x) => (log += x));
  child.stdout.on("data", (x) => (log += x));
  return { child, log: () => log };
}
export async function serveTest() {
  const { child, log } = start();
  for (let i = 0; i < 150 && !log().includes(url); i++) {
    if (child.exitCode !== null) throw Error("Startup gagal");
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!log().includes(url)) {
    child.kill();
    throw Error("Startup timeout");
  }
  return {
    async stop() {
      if (child.exitCode === null) {
        child.kill();
        await once(child, "exit");
      }
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
      assert.doesNotMatch(
        log(),
        /testing-one|Nasi goreng|500000|Telegram|Cookie|password/i,
      );
    },
    async conflict() {
      const second = start();
      await once(second.child, "exit");
      assert.equal(second.child.exitCode, 1);
      assert.ok(
        second.log().includes("port " + port) && second.log().includes("PORT"),
      );
      assert.doesNotMatch(second.log(), /EADDRINUSE|Telegram|server\.ts:/);
      assert.equal((await fetch(url + "/api/status")).status, 200);
    },
  };
}
