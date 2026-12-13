import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { ledger } from "./ledger.ts";
import { z } from "zod";
export function protect(
  app: Hono,
  store: ReturnType<typeof ledger>,
  port: number,
  now = Date.now,
) {
  const sessions = new Map<string, number>();
  const random = () => randomBytes(32).toString("hex");
  let mutations: number[] = [];
  let attempts: number[] = [];
  app.use("*", async (c, next) => {
    for (const [id, time] of sessions) if (time <= now()) sessions.delete(id);
    const host = c.req.header("host");
    if (!["localhost:" + port, "127.0.0.1:" + port].includes(host || ""))
      return c.json({ code: "HOST", error: "Host tidak valid" }, 403);
    if (c.req.method !== "GET") {
      if (c.req.header("origin") !== "http://" + host)
        return c.json({ code: "ORIGIN", error: "Akses ditolak" }, 403);
      if (c.req.header("content-type") !== "application/json")
        return c.json({ code: "CONTENT_TYPE", error: "Gunakan JSON" }, 415);
    }
    c.header("Cache-Control", "no-store");
    c.header(
      "Content-Security-Policy",
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'",
    );
    c.header("X-Content-Type-Options", "nosniff");
    await next();
  });
  app.use(
    "/api/*",
    bodyLimit({
      maxSize: 16384,
      onError: (c) =>
        c.json({ code: "BODY_LIMIT", error: "Permintaan terlalu besar." }, 413),
    }),
  );
  app.get("/api/status", (c) =>
    c.json({
      setup: !store.get("owner"),
      active: (sessions.get(getCookie(c, "sid") || "") || 0) > now(),
    }),
  );
  app.post("/api/login", async (c) => {
    attempts = attempts.filter((t) => now() - t < 60000);
    if (attempts.length >= 6)
      return c.json(
        {
          code: "RATE_LIMIT",
          error: "Tunggu satu menit sebelum mencoba lagi.",
        },
        429,
      );
    attempts.push(now());
    const { password, setup } = z
      .strictObject({
        password: z.string().min(10).max(128),
        setup: z.boolean(),
      })
      .parse(await c.req.json());
    const owner = store.get("owner");
    if (setup !== !owner)
      return c.json(
        { code: "SETUP_CONFLICT", error: "Muat ulang halaman." },
        409,
      );
    const [salt, hash] = owner?.split(":") || [random(), ""];
    const key = scryptSync(password, salt!, 64);
    if (!owner) {
      if (
        !store.db
          .prepare("INSERT OR IGNORE INTO config VALUES(?,?)")
          .run("owner", salt + ":" + key.toString("hex")).changes
      )
        return c.json({ code: "SETUP_CONFLICT", error: "Muat ulang." }, 409);
    } else if (!timingSafeEqual(key, Buffer.from(hash, "hex")))
      return c.json({ code: "UNAUTHORIZED", error: "Kata sandi salah." }, 401);
    attempts = [];
    sessions.delete(getCookie(c, "sid") || "");
    const sid = random();
    sessions.set(sid, now() + 12 * 3600000);
    setCookie(c, "sid", sid, {
      httpOnly: true,
      sameSite: "Strict",
      path: "/",
      maxAge: 43200,
    });
    return c.json({ ok: true });
  });
  app.use("/api/*", async (c, next) => {
    if ((sessions.get(getCookie(c, "sid") || "") || 0) <= now())
      return c.json({ code: "UNAUTHORIZED", error: "Sesi berakhir." }, 401);
    if (c.req.method === "POST" && c.req.path !== "/api/logout") {
      mutations = mutations.filter((t) => now() - t < 60000);
      if (mutations.length >= 120)
        return c.json({ code: "RATE_LIMIT", error: "Tunggu satu menit." }, 429);
      mutations.push(now());
    }
    await next();
  });
  app.post("/api/logout", async (c) => {
    z.strictObject({}).parse(await c.req.json());
    sessions.delete(getCookie(c, "sid") || "");
    deleteCookie(c, "sid", { path: "/" });
    return c.json({ ok: true });
  });
}
