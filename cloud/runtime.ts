import postgres from "postgres";
import { supabaseCA } from "./supabase-ca.ts";
import { z } from "zod";
import { cloudApp } from "./app.ts";
import { digest, type Database, type Query } from "./store.ts";

export function settings(env: NodeJS.ProcessEnv) {
  const url = z
    .string()
    .trim()
    .regex(/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/)
    .parse(env.VITE_SUPABASE_URL)
    .replace(/\/$/, "");
  const key = z
    .string()
    .trim()
    .startsWith("sb_publishable_")
    .min(20)
    .parse(env.VITE_SUPABASE_PUBLISHABLE_KEY);
  const owner = z.uuid().parse(env.OWNER_USER_ID).toLowerCase();
  const uri = new URL(z.string().parse(env.DATABASE_URL));
  const ref = new URL(url).hostname.split(".")[0];
  if (
    !["postgres:", "postgresql:"].includes(uri.protocol) ||
    uri.username !== "postgres." + ref ||
    !uri.hostname.endsWith(".pooler.supabase.com") ||
    uri.port !== "6543" ||
    !uri.password ||
    uri.pathname !== "/postgres" ||
    uri.hash
  )
    throw Error("Konfigurasi pooler tidak cocok.");
  uri.search = "";
  return { url, key, owner, connection: uri.href };
}

export function connect(connection: string) {
  return postgres(connection, {
    ssl: { ca: supabaseCA, rejectUnauthorized: true },
    prepare: false,
    max: 1,
    max_pipeline: 1,
    idle_timeout: 10,
    connect_timeout: 8,
    fetch_types: false,
    onnotice: () => {},
  });
}

export function runtime(env: NodeJS.ProcessEnv) {
  const { url, key, owner, connection } = settings(env);
  const pool = connect(connection);
  const db: Database = async <T>(work: (q: Query) => Promise<T>) => {
    const result = await pool.begin(async (sql) => {
      await sql.unsafe("set local search_path = rupiahku, pg_catalog");
      return {
        value: await work(async (text, args = []) =>
          Array.from(await sql.unsafe(text, args)),
        ),
      };
    });
    return result.value;
  };
  return cloudApp({
    db,
    owner,
    secret: digest("rupiahku-preview:" + connection),
    async authenticate(email, password) {
      const response = await fetch(url + "/auth/v1/token?grant_type=password", {
        method: "POST",
        redirect: "error",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(10000),
      });
      if (response.status === 400 || response.status === 422) return undefined;
      if (!response.ok) throw Error("Auth tidak tersedia");
      const { user } = z
        .object({
          user: z.object({
            id: z.uuid(),
            email_confirmed_at: z.string().min(1),
          }),
        })
        .parse(await response.json());
      return user.id;
    },
  });
}
