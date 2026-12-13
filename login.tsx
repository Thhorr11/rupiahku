import { useState } from "react";
import { Layers, ShieldCheck, Eye, EyeOff, ArrowRight } from "lucide-react";
import { api } from "./client.ts";
export function Brand() {
  return (
    <div className="brand">
      <span>
        <Layers size={24} />
      </span>
      Rupiahku
    </div>
  );
}
export function Login({ setup, cloud }: { setup: boolean; cloud?: boolean }) {
  const [busy, wait] = useState(false);
  const [error, err] = useState(""),
    [visible, show] = useState(false);
  return (
    <main className="welcome">
      <section className="gate">
        <article>
          <Brand />
          <div>
            <h1>
              Keuangan pribadi,
              <br />
              <em>lebih tertata.</em>
            </h1>
            <p>
              Catat transaksi, pantau saldo, dan lihat ke mana uangmu pergi.
            </p>
          </div>
          <svg viewBox="0 0 400 205" aria-hidden="true">
            <defs>
              <linearGradient id="a" x2="1" y2="1">
                <stop stopColor="#efffa6" />
                <stop offset="1" stopColor="#a4df74" />
              </linearGradient>
              <pattern
                id="stripe"
                width="7"
                height="7"
                patternUnits="userSpaceOnUse"
              >
                <path d="M0 7L7 0" stroke="#175147" opacity=".24" />
              </pattern>
            </defs>
            <g transform="rotate(-12 195 110)">
              <rect
                x="58"
                y="39"
                width="245"
                height="148"
                rx="19"
                fill="#4e9781"
              />
              <rect
                x="74"
                y="24"
                width="245"
                height="148"
                rx="19"
                fill="url(#a)"
              />
              <circle cx="270" cy="93" r="46" fill="url(#stripe)" />
              <text
                x="102"
                y="70"
                fontWeight="800"
                fontSize="28"
                fill="#154537"
              >
                Rp
              </text>
              <path
                d="M105 132h28m12 0h28m12 0h28"
                stroke="#28604e"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </g>
            <rect
              x="208"
              y="89"
              width="143"
              height="104"
              rx="17"
              fill="#f3fff8"
            />
            {[24, 43, 34, 61, 74].map((h, i) => (
              <rect
                key={i}
                x={227 + i * 22}
                y={178 - h}
                width="14"
                height={h}
                rx="5"
                fill={i === 4 ? "#92cb59" : "#1f7058"}
              />
            ))}
            <path
              d="M350 23q1 22 22 22-21 1-22 22-1-21-22-22 21 0 22-22"
              fill="#e4ff9c"
            />
          </svg>
        </article>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (setup && f.get("password") !== f.get("repeat"))
              return err("Kata sandi belum sama.");
            if (busy) return;
            wait(true);
            try {
              await api("login", {
                setup,
                ...(cloud ? { email: f.get("email") } : {}),
                password: f.get("password"),
              });
              location.reload();
            } catch (x) {
              wait(false);
              err(x instanceof Error ? x.message : "Gagal masuk");
            }
          }}
        >
          <div className="badge">
            <ShieldCheck size={15} /> Akses pribadi
          </div>
          <h2>{setup ? "Buat kata sandi" : "Selamat datang kembali"}</h2>
          <p>
            {setup
              ? "Lindungi catatan keuanganmu di perangkat ini."
              : "Masuk untuk melihat keuanganmu."}
          </p>
          {cloud && (
            <label>
              Email pemilik
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
                maxLength={254}
              />
            </label>
          )}
          <label>
            Kata sandi
            <div className="field">
              <input
                type={visible ? "text" : "password"}
                name="password"
                placeholder={
                  cloud ? "Kata sandi akun Rupiahku" : "Minimal 10 karakter"
                }
                required
                minLength={cloud ? 1 : 10}
                maxLength={128}
                autoComplete={setup ? "new-password" : "current-password"}
              />
              <button
                type="button"
                aria-label="Tampilkan kata sandi"
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {setup && (
            <label>
              Konfirmasi kata sandi
              <input
                type={visible ? "text" : "password"}
                name="repeat"
                placeholder="Ulangi kata sandi"
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {error && <strong role="alert">{error}</strong>}
          <button disabled={busy} className="primary">
            {setup ? "Mulai sekarang" : "Masuk"} <ArrowRight size={18} />
          </button>
          <small>
            {cloud
              ? "Rupiahku online · Supabase"
              : "Data tersimpan lokal di komputer ini."}
          </small>
        </form>
      </section>
    </main>
  );
}
