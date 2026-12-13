# Rupiahku di Vercel dan Supabase

Backend cloud berada di api/handler.ts dan cloud/. Server Windows tetap memakai SQLite melalui npm.cmd start. Kedua basis tidak saling menyinkronkan. Jangan memasukkan transaksi pribadi di dua tempat. Tidak ada impor otomatis. Simpan backup versi lokal sebelum memindahkan data. Jangan menjalankan skrip migrasi SQLite untuk mengisi PostgreSQL.

## Persiapan pemilik

Gunakan satu proyek Supabase khusus dengan satu akun email terkonfirmasi, pendaftaran publik dan login anonim mati. Skema privat supabase/001_rupiahku.sql harus sudah dibuat sekali dengan 11 tabel ber-RLS. Jangan menjalankan ulang skrip jika skema sudah ada. Jangan membuka skema ke Data API atau memberi izin langsung ke anon dan authenticated.

Simpan empat variabel di .env.local pada root proyek. Jangan mengirim nilainya melalui chat, menyertakan dalam tangkapan layar, atau memasukkannya ke Git.

| Nama | Isi |
|---|---|
| VITE_SUPABASE_URL | URL HTTPS proyek Supabase |
| VITE_SUPABASE_PUBLISHABLE_KEY | Publishable key berawalan sb_publishable_ |
| DATABASE_URL | URI Transaction pooler proyek yang sama, pengguna postgres.PROJECT_REF, port 6543, database postgres. Gunakan password database dengan pengodean persen jika diperlukan |
| OWNER_USER_ID | UID akun Supabase Auth yang diizinkan |

Nama dua variabel pertama mengikuti konfigurasi awal. Vite tidak memuat .env lokal saat build. Seluruh pengaturan dibaca oleh server. Koneksi database menggunakan TLS dengan verifikasi sertifikat dan prepared statements nonaktif. URI pooler postgres memiliki hak luas. Batasi akses konfigurasi Vercel pada pemilik dan jangan memasukkannya di Preview untuk cabang kode tidak tepercaya. RLS tidak membatasi peran pemilik tabel. Otorisasi backend tetap wajib.

## Pemeriksaan langsung yang dijalankan pemilik

Di CMD dalam folder proyek, jalankan perintah berikut.

```cmd
npm.cmd run cloud:check
```

Perintah hanya membaca .env.local, memeriksa format, memanggil endpoint pengaturan Auth, dan memakai transaksi PostgreSQL READ ONLY untuk memeriksa akun pemilik, skema, view, RLS serta izin. Tidak meminta kata sandi login aplikasi dan tidak menampilkan isi variabel atau transaksi. Jika gagal, periksa langkah terakhir yang tertera. Kegagalan TLS perlu diselesaikan dengan konfigurasi sertifikat yang benar. Pertahankan verifikasi TLS.

### Jika koneksi gagal

- DB_PASSWORD berarti PostgreSQL menolak autentikasi. Di Connect → Transaction pooler salin URI terbaru. Ganti seluruh placeholder termasuk tanda kurung siku dengan password database yang sudah di-encode satu kali. Contoh sintetis `Uji@A#50%` menjadi `Uji%40A%2350%25`. Jangan mengirim password ke situs encoder. Jika mengubah password database, perbarui juga klien lain yang memakai kredensial tersebut.
- TLS_CA berarti sertifikat tidak dapat diverifikasi. Backend dan pemeriksaan memakai Supabase Root 2021 CA yang dibundel di cloud/supabase-ca.ts untuk koneksi PostgreSQL saja. Saat rotasi, cocokkan sertifikat resmi di Database Settings → SSL Configuration, perbarui berkas CA dan fingerprint tes bersama. Jangan matikan verifikasi TLS.

## Pengujian tanpa akun Supabase asli

```cmd
npm.cmd run build
npm.cmd test
node smoke.mjs
npm.cmd run cloud:smoke
```

PGlite menjalankan PostgreSQL di memori dengan peran uji. Playwright memakai Edge dan data sintetis. Pengujian ini tidak memakai pooler nyata, autentikasi nyata atau infrastruktur Vercel. Dependensi baru postgres digunakan di server dan @electric-sql/pglite hanya di pengujian.

## Penerapan terpisah setelah pemeriksaan

1. Di proyek Vercel buka Settings → Environment Variables. Tambahkan empat nilai di atas untuk Production. Jadikan DATABASE_URL sensitif. Gunakan root proyek, preset Vite dan Node 22.x. Gunakan perintah build serta output dist di vercel.json. Jangan mengatur direktori root menjadi dist.
2. Periksa git status dan git diff sebelum mengirim kode. Pastikan semua file kode baru termasuk api/, cloud/, categories.ts, vite.config.ts, vercel.json, .vercelignore, supabase/001_rupiahku.sql dan tes ikut. Kecualikan .env*, database dan backup. Push ke branch produksi yang terhubung dapat memicu deployment otomatis.
3. Sesudah deployment, periksa /api/status lewat HTTPS. Sebelum login hasil harus memuat cloud true, setup false dan active false. Jika muncul layar pembuatan kata sandi lokal, hentikan dan periksa routing. Perubahan variabel Vercel memerlukan deployment baru.
4. Buka URL yang sama di Chrome Android. Login dengan email dan kata sandi pemilik Supabase Auth. Jangan gunakan password database. Pastikan logout menutup akses. Gunakan proyek uji terpisah untuk simulasi penulisan sebelum impor. Jangan menambahkan wallet uji pada tujuan impor data lama.

Auth memeriksa email dan kata sandi melalui Supabase serta mencocokkan UID sebelum membuat sesi aplikasi lokal server selama 12 jam. Cookie Secure HttpOnly SameSite Strict. Hanya hash ID sesi disimpan di tabel config. Logout membatalkan sesi aplikasi saat ini. Mengubah password Auth tidak langsung mencabut sesi aplikasi yang sudah aktif. Tidak ada polling Telegram di Vercel.

Rute save menggunakan transaksi dan advisory lock PostgreSQL satu pemilik. Query state mengambil seluruh transaksi efektif ke backend untuk proyeksi. Performa cloud serta batas ukuran respons ekspor Vercel belum diukur. Jangan menyamakan hasil benchmark SQLite lokal dengan cloud.

Referensi resmi mencakup [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js), [variabel Vercel](https://vercel.com/docs/environment-variables) dan [koneksi PostgreSQL Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres).
