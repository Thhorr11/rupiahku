# Desain arsitektur sistem

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Batas sistem

Usulan [ADR-001](../decisions/ADR-001.md) menempatkan seluruh operasi keuangan di satu backend TypeScript. Pemilik menggunakan antarmuka web atau bot. Laptop boleh mati sepanjang penggunaan inti.

```mermaid
flowchart LR
  W[React dan Vite di Pages] --> A[Autentikasi web]
  A --> H[Worker Hono]
  T[Telegram] --> V[Verifikasi webhook]
  V --> H
  H --> P[Parser dan validasi Zod]
  P --> E[Mesin transaksi]
  E --> D[(D1)]
  H --> Q[Laporan baca saja]
  Q --> D
  C[Cron] --> J[Pekerjaan terjadwal]
  J --> D
  J --> B[Salinan terlindungi]
  H -.-> I[Adaptor AI V3]
  L[Klien lokal] -->|polling keluar| H
```

## Tanggung jawab

| Modul | Masukan dan keluaran | Batas perubahan |
|---|---|---|
| Adaptor HTTP dan bot | Permintaan menjadi identitas, ID permintaan dan perintah | Hanya menerjemahkan protokol dan respons |
| Parser | Teks menjadi kandidat nominal, jenis, tanggal, wallet dan kategori | Dapat mengembalikan pertanyaan tanpa menyimpan transaksi |
| Domain | Perintah tervalidasi menjadi revisi, entri dan audit | Fungsi murni untuk hitungan, tanpa dependensi UI atau model |
| Repositori Drizzle | Perubahan menjadi satu operasi atomik | Satu jalur tulis, skema melalui migrasi |
| Analitik | Entri efektif menjadi ringkasan dan CSV | Gunakan filter periode yang sama pada seluruh tampilan |
| Penjadwal | Waktu WIB dan aturan menjadi pekerjaan unik | V1 backup, V2 laporan, pengingat dan draf rutin |
| Adaptor AI | Data minimum menjadi usulan tervalidasi | V3 dapat dimatikan secara independen |

## Jalur tulis

1. Verifikasi kanal dan identitas, batasi laju, lalu periksa kunci permintaan. Untuk pengiriman ulang yang selesai, kembalikan hasil tersimpan.
2. Parser menentukan kolom transaksi. Untuk input ambigu, simpan hanya status klarifikasi dan ikat jawaban ke draf pemilik.
3. Domain memeriksa versi, referensi aktif, batas nominal dan dampak saldo. Repositori menjalankan [protokol commit](DATABASE_DESIGN.md).
4. Sesudah commit, kirim balasan. Jika balasan gagal, pertahankan transaksi dan sediakan riwayat untuk verifikasi. Jangan mengulang pencatatan dengan kunci baru.

## Ketersediaan dan kapasitas

Dashboard membaca ulang setelah perubahan dan saat kembali aktif. Untuk 50.000 transaksi, gunakan paginasi kursor dan agregasi di database. Uji rencana kueri sebelum menambah cache. Ukur P95 per rute tanpa menyimpan isi permintaan.

Jika Telegram terganggu, gunakan form web. Jika autentikasi web gagal, tutup akses web dan pertahankan verifikasi bot independen. Jika D1 gagal, hentikan mutasi dan laporkan status. Jika kuota menipis, hentikan AI lalu sinkronisasi opsional. Prioritaskan pencatatan, akses aman dan pemulihan.

## Validasi Sprint 0

Uji autentikasi pada hostname gratis, isolasi webhook dari sesi web, rollback batch bersyarat, ekspor otomatis tanpa laptop dan pemulihan 50.000 transaksi. Catat bukti biaya dan latensi. Bila syarat gagal, evaluasi alternatif sebelum menetapkan stack. Lihat [panduan operasi](../operations/DEPLOYMENT_GUIDE.md).

## Implementasi lokal Rupiahku V1.1 dan V2.1

server.ts memulai Hono di loopback setelah config.ts menentukan direktori dan port. security.ts memasang kontrol akses sebelum routes.ts melayani React dan API. telegram.ts baru dimulai di callback bind. Tidak ada efek jaringan saat domain.ts diimpor.

main.tsx mengatur navigasi, filter dan urutan refresh. login.tsx, panels.tsx, transaction-form.tsx, plans.tsx, plan-form.tsx dan fields.tsx merender tampilan. client.ts menangani HTTP dan 401. Hanya preferensi sembunyikan nominal disimpan di browser.

domain.ts menyediakan skema Zod, tanggal, alokasi komponen dan parser. ledger.ts mengoordinasi BEGIN IMMEDIATE, replay, versi, validasi dan commit. repository.ts menyediakan akses tabel lama. planning.ts memuat relasi, memproyeksikan rencana dan menerapkan perintah dalam transaksi ledger. report.ts menghitung laporan dan CSV. Cache riwayat efektif server diganti saat nomor audit berubah. Halaman transaksi mengirim maksimal 25 baris. Riwayat rencana masih dimuat penuh. migration.ts menangani snapshot dan pemulihan. Lihat README untuk operasi Windows.
