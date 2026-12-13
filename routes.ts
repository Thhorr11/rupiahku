import { planning } from "./planning.ts";
import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { ledger, Problem, commands, today } from "./ledger.ts";
import { report, csv, filters } from "./report.ts";
import { protect } from "./security.ts";
import { z } from "zod";
export function routes(
  store: ReturnType<typeof ledger>,
  port: number,
  now = Date.now,
) {
  const app = new Hono();
  protect(app, store, port, now);
  let cache: ReturnType<typeof store.state> | undefined,
    stamp = -1;
  function view(query: unknown, all = false) {
    const f = filters.parse(query);
    const seq = Number(
      store.db.prepare("SELECT max(seq) n FROM audit").get()?.n,
    );
    // Replay only revisions written since the last read. Corrections replace
    // the original ID and a void removes it from the effective list.
    if (!cache || seq !== stamp) {
      if (!cache || seq < stamp) cache = store.state();
      else {
        const changed = store.db
          .prepare(
            "SELECT id,payload FROM revision WHERE seq>? AND seq<=? ORDER BY seq",
          )
          .all(stamp, seq);
        const effective = new Map(cache.items.map((t) => [t.id, t]));
        for (const row of changed) {
          if (row.payload)
            effective.set(Number(row.id), JSON.parse(String(row.payload)));
          else effective.delete(Number(row.id));
        }
        cache = { ...store.state(0), items: Array.from(effective.values()) };
      }
      cache.items.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
      stamp = seq;
    }
    return {
      ...report({ ...cache, today: today() }, f, all),
      planning: planning(store.db, cache.wallets, f.through),
    };
  }
  app.get("/api/planning", (c) =>
    c.json(
      planning(
        store.db,
        store.state(0).wallets,
        filters.parse(c.req.query()).through,
      ),
    ),
  );
  app.get("/api/planning/:id", (c) => {
    const p = planning(store.db, store.state(0).wallets).plans.find(
      (p) => p.id === Number(c.req.param("id")),
    );
    return p ? c.json(p) : c.notFound();
  });
  app.get("/api/transaction/:id", (c) => {
    const rows = store.db
      .prepare(
        "SELECT version,payload FROM revision WHERE id=? ORDER BY version DESC",
      )
      .all(Number(c.req.param("id")));
    return rows.length
      ? c.json({
          voided: !rows[0].payload,
          item: JSON.parse(String(rows.find((x) => x.payload)?.payload)),
        })
      : c.notFound();
  });
  app.get("/api/state", (c) => c.json(view(c.req.query())));
  app.get("/api/export", (c) => {
    c.header("Content-Disposition", 'attachment; filename="transaksi.csv"');
    return c.body(csv(view(c.req.query(), true)), 200, {
      "Content-Type": "text/csv; charset=utf-8",
    });
  });
  app.post("/api/save", async (c) => {
    const body = z
      .strictObject({
        key: z.string().regex(/^[\da-f-]{36}$/i),
        command: commands,
        proof: z.string().max(64).optional(),
        expectedSeq: z.number().int().positive().optional(),
        preview: z.boolean().optional(),
      })
      .parse(await c.req.json());
    const f = filters.parse(c.req.query());
    const result = store.write(
      body.command,
      "web:" + body.key,
      "web",
      body.proof,
      body.preview,
      body.expectedSeq,
      f.through,
    );
    return c.json({ ...view(f), result });
  });
  app.onError((e, c) => {
    if (e instanceof Problem)
      return c.json(
        { code: e.code, error: e.message, details: e.details },
        ["KEY_REUSED", "VERSION_CONFLICT"].includes(e.code) ? 409 : 422,
      );
    if (e instanceof SyntaxError || e instanceof z.ZodError)
      return c.json(
        {
          code: e instanceof SyntaxError ? "BAD_JSON" : "VALIDATION",
          error: "Periksa kolom, tanggal dan nominal.",
        },
        400,
      );
    return c.json(
      { code: "TEMPORARY", error: "Periksa riwayat lalu coba lagi." },
      503,
    );
  });
  app.use("*", async (c, next) => {
    if (!/^\/(?:index\.html|assets\/index-[\w-]+\.(js|css))?$/.test(c.req.path))
      return c.notFound();
    return serveStatic({ root: "./dist" })(c, next);
  });
  return app;
}
