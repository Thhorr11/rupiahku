import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { Problem } from "../domain.ts";
import { filters, csv } from "../report.ts";
import { digest, saveBody, state, write, type Database } from "./store.ts";

type Options = {
  db: Database;
  owner: string;
  secret: string;
  authenticate: (
    email: string,
    password: string,
  ) => Promise<string | undefined>;
};
const cookie = "__Host-rupiahku";
const sid = (c: Context) => getCookie(c, cookie);
const sessionKey = (id: string) => "session:" + digest(id);
export function cloudApp({ db, owner, secret, authenticate }: Options) {
  const app = new Hono();
  async function active(c: Context) {
    const id = sid(c);
    if (!id) return false;
    return db(
      async (q) =>
        (
          await q(
            "select 1 from config where key=$1 and value::json->>'owner'=$2 and (value::json->>'expires')::bigint>$3",
            [sessionKey(id), owner, Date.now()],
          )
        ).length === 1,
    );
  }
  async function limit(scope: string, max: number) {
    const window = Math.floor(Date.now() / 60000);
    const [row] = await db((q) =>
      q(
        `insert into config(key,value) values ($1,$2)
 on conflict(key) do update set value=case when split_part(config.value,':',1)=$3
 then $3||':'||(split_part(config.value,':',2)::integer+1)::text else excluded.value end returning value`,
        ["rate:" + scope, window + ":1", String(window)],
      ),
    );
    return Number(String(row.value).split(":")[1]) <= max;
  }
  const limited = (c: Context) =>
    c.json(
      { code: "RATE_LIMIT", error: "Tunggu satu menit lalu coba lagi." },
      429,
    );
  app.use("*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");
    c.header("X-Content-Type-Options", "nosniff");
    const url = new URL(c.req.url);
    if (url.protocol !== "https:" || url.host !== c.req.header("host"))
      return c.json({ code: "HOST", error: "Gunakan HTTPS." }, 403);
    if (c.req.method !== "GET") {
      if (c.req.header("origin") !== url.origin)
        return c.json({ code: "ORIGIN", error: "Akses ditolak." }, 403);
      if (c.req.header("content-type") !== "application/json")
        return c.json({ code: "CONTENT_TYPE", error: "Gunakan JSON." }, 415);
    }
    await next();
  });
  app.use(
    "*",
    bodyLimit({
      maxSize: 16384,
      onError: (c) =>
        c.json({ code: "BODY_LIMIT", error: "Permintaan terlalu besar." }, 413),
    }),
  );
  app.get("/api/status", async (c) =>
    c.json({ setup: false, cloud: true, active: await active(c) }),
  );
  app.post("/api/login", async (c) => {
    if (!(await limit("login", 6))) return limited(c);
    const { email, password } = z
      .strictObject({
        setup: z.literal(false),
        email: z.email().max(254),
        password: z.string().min(1).max(256),
      })
      .parse(await c.req.json());
    if ((await authenticate(email, password)) !== owner)
      return c.json(
        { code: "UNAUTHORIZED", error: "Email atau kata sandi tidak sesuai." },
        401,
      );
    const token = randomBytes(32).toString("hex"),
      ttl = 43200;
    await db(async (q) => {
      await q(
        "delete from config where key=$1 or case when key like 'session:%' then (value::json->>'expires')::bigint<=$2 else false end",
        [sessionKey(sid(c) ?? ""), Date.now()],
      );
      await q("insert into config values($1,$2)", [
        sessionKey(token),
        JSON.stringify({ owner, expires: Date.now() + ttl * 1000 }),
      ]);
    });
    setCookie(c, cookie, token, {
      secure: true,
      httpOnly: true,
      sameSite: "Strict",
      path: "/",
      maxAge: ttl,
    });
    return c.json({ ok: true });
  });
  app.use("*", async (c, next) => {
    if (!(await active(c)))
      return c.json({ code: "UNAUTHORIZED", error: "Sesi berakhir." }, 401);
    await next();
  });
  app.post("/api/logout", async (c) => {
    z.strictObject({}).parse(await c.req.json());
    await db((q) =>
      q("delete from config where key=$1", [sessionKey(sid(c)!)]),
    );
    deleteCookie(c, cookie, { secure: true, path: "/" });
    return c.json({ ok: true });
  });
  app.post("/api/save", async (c) => {
    if (!(await limit("save", 120))) return limited(c);
    const body = saveBody.parse(await c.req.json()),
      f = filters.parse(c.req.query());
    return c.json(await db((q) => write(q, body, f, owner, secret)));
  });
  const read = (c: Context, all = false) => {
    const f = filters.parse(c.req.query());
    return db((q) => state(q, f, all));
  };
  app.get("/api/state", async (c) => c.json(await read(c)));
  app.get("/api/planning", async (c) => c.json((await read(c)).planning));
  app.get("/api/planning/:id", async (c) => {
    const p = (await read(c)).planning.plans.find(
      (x) => x.id === Number(c.req.param("id")),
    );
    return p ? c.json(p) : c.notFound();
  });
  app.get("/api/transaction/:id", async (c) => {
    const id = z.coerce.number().int().positive().parse(c.req.param("id"));
    const rows = await db((q) =>
      q("select payload from revision where id=$1 order by version desc", [id]),
    );
    return rows.length
      ? c.json({
          voided: !rows[0].payload,
          item: JSON.parse(String(rows.find((x) => x.payload)?.payload)),
        })
      : c.notFound();
  });
  app.get("/api/export", async (c) =>
    c.body(csv(await read(c, true)), 200, {
      "Content-Disposition": 'attachment; filename="transaksi.csv"',
      "Content-Type": "text/csv; charset=utf-8",
    }),
  );
  app.onError((e, c) => {
    if (e instanceof Problem)
      return c.json(
        { code: e.code, error: e.message, details: e.details },
        ["KEY_REUSED", "VERSION_CONFLICT"].includes(e.code) ? 409 : 422,
      );
    if (e instanceof SyntaxError || e instanceof z.ZodError)
      return c.json({ code: "VALIDATION", error: "Periksa isian." }, 400);
    if ("code" in e && e.code === "23505")
      return c.json({ code: "CONFLICT", error: "Data sudah ada." }, 409);
    return c.json(
      {
        code: "TEMPORARY",
        error: "Layanan belum tersedia. Cek koneksi dan konfigurasi server.",
      },
      503,
    );
  });
  return app;
}
