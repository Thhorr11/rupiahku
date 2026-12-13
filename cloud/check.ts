// Explicit owner-run check. Never log configuration, SQL errors or HTTP bodies.
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { settings, connect } from "./runtime.ts";
import { z } from "zod";
import { databaseDiagnostic } from "./diagnostic.ts";

async function checkCloud() {
  let step = "Berkas .env.local atau format empat variabel";
  let database = false;
  try {
    const env = parseEnv(readFileSync(".env.local", "utf8"));
    const { connection, url, owner, key } = settings(env);
    console.log("Konfigurasi lokal OK");
    step = "Project URL, publishable key atau koneksi Supabase Auth";
    const response = await fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw Error();
    const auth = z
      .object({
        disable_signup: z.boolean(),
        external: z.object({ email: z.boolean() }),
        anonymous_users_enabled: z.boolean().optional(),
      })
      .parse(await response.json());
    step = "Nonaktifkan pendaftaran dan akses anonim, aktifkan login email";
    if (
      !auth.disable_signup ||
      !auth.external.email ||
      auth.anonymous_users_enabled
    )
      throw Error();
    console.log("Supabase Auth OK");
    step = "Koneksi Transaction pooler PostgreSQL";
    database = true;
    const sql = connect(connection);
    try {
      await sql.begin("read only", async (tx) => {
        await tx.unsafe("select 1");
        console.log("PostgreSQL OK");
        step = "Periksa OWNER_USER_ID dan konfirmasi email pemilik";
        const [user] =
          await tx`select exists(select 1 from auth.users where id=${owner}::uuid and email_confirmed_at is not null and deleted_at is null) as valid`;
        if (!user.valid) throw Error();
        console.log("Akun pemilik OK");
        step = "Periksa skema rupiahku, RLS, dan izin akses";
        const [schema] =
          await tx`select count(*)::int as n,bool_and(relrowsecurity) as secured,
not has_schema_privilege('anon','rupiahku','usage') and not has_schema_privilege('authenticated','rupiahku','usage') as restricted
from pg_catalog.pg_class where relnamespace='rupiahku'::regnamespace and relkind='r'
and relname in ('config','audit','category','wallet','revision','entry','plan','due','payment','reserve_event','receipt')`;
        if (schema.n !== 11 || !schema.secured || !schema.restricted)
          throw Error();
        await tx.unsafe("select 1 from rupiahku.current_revision limit 0");
        console.log("Skema dan RLS OK (11/11)");
      });
    } finally {
      await sql.end({ timeout: 2 });
    }
    console.log("Pemeriksaan cloud selesai. Tidak ada data yang diubah.");
  } catch (error) {
    console.error("Pemeriksaan gagal. " + step + ".");
    if (
      database &&
      (step.startsWith("Koneksi") ||
        (error instanceof Error && "code" in error))
    )
      console.error(databaseDiagnostic(error));
    process.exitCode = 1;
  }
}
await checkCloud();
