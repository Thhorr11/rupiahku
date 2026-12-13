# Hasil uji Rupiahku · 13 Desember 2026

Lingkungan Windows, Node.js 22.23.5, Edge headless melalui Playwright, Intel Core i5-1135G7, 8 prosesor logis, RAM 24 GiB. Semua data sintetis di :memory: atau direktori sementara dengan port loopback terpisah dan Telegram nonaktif. Tidak ada migrasi data pribadi.

## Perintah dan bukti

| Perintah | Hasil |
|---|---|
| npm.cmd run build | Lulus sebelum dan sesudah perubahan. Peringatan bundler lucide-react dan Zod |
| npm.cmd test | Awal 3/3, tahap skema lama 6/6, akhir 19/19. Tidak ada skip |
| node smoke.mjs | Browser OK, T02 OK. Alur lama dan rencana |
| node benchmark.mjs | 50.000 transaksi awal. Backup, restore ke folder lain, simulate dan apply CLI lulus pada data uji |

Dua tes reproduksi mula-mula gagal karena waktu acuan diabaikan dan confirm saja diterima. Keduanya lulus sesudah perubahan. Tes void lama disesuaikan agar mengirim hanya ID dan versi sesuai validasi ketat. tests/legacy.ts mempertahankan implementasi awal untuk membangun fixture skema 0. Sesi tidak disimpan dalam SQLite. Login ulang memakai hash scrypt sintetis dari skema lama.

## Matriks penerimaan PRD lanjutan

| ID | Status | Bukti pengujian |
|---|---|---|
| T01 | Lulus | Build, parser, dua halaman berisi 25 dan 6 ID unik, CSV 31 hasil |
| T02 | Lulus | Proses uji kedua keluar dengan pesan port dan PORT, proses pertama tetap menjawab |
| T03 | Lulus | Token negatif kedaluwarsa akibat perubahan saldo, retry identik satu seq, payload lain 409 |
| T04 | Lulus | Respons tertunda, refresh gagal, 401, WIB 16.59/17.00 UTC, seri, kategori manual dan transfer ke diri sendiri |
| T05 | Lulus | 360, 768, 1280 px, zoom CSS 200% pada 1280, nominal panjang, Escape dan fokus, privasi, filter dan kosong |
| T06 | Lulus | Setup bersaing, tanpa sesi, Origin asing, JSON rusak, rate limit login dan simpan, logout dan jam sesi maju 12 jam |
| T07 | Lulus | CSV formula dengan tanda kutip dan baris baru, HTTP privat 404, pemeriksaan log proses sintetis, polling mati |
| T08 | Lulus | 50%, kas Rp1.000.000, bebas Rp700.000 lalu Rp800.000, arsip terikat ditolak |
| T09 | Lulus | Kas Rp950.000, tabungan Rp150.000, bebas Rp800.000, belanja Rp50.000 |
| T10 | Lulus | Belum didanai Rp50.000, bebas tetap Rp650.000, kas akhir Rp850.000 |
| T11 | Lulus | Kas Rp500.000 dan Rp800.000, pendapatan nol |
| T12 | Lulus | Kas Rp385.000, sisa pokok Rp120.000, bunga Rp5.000, lebih bayar ditolak |
| T13 | Lulus | 31 Jan, 28 Feb, 31 Mar 2027. Rp33.333, Rp33.333, Rp33.334 |
| T14 | Lulus | Sisa tiga tagihan Rp408.000, pokok Rp390.000, kas turun Rp136.000, belanja Rp6.000 |
| T15 | Lulus | Sisa Rp100.000, bunga nol, Sebagian dan Terlambat |
| T16 | Lulus | Pembatalan diulang, kas dan cadangan kembali sekali, edit serta void langsung ditolak |
| T17 | Lulus | Dua permintaan versi sama, satu diterima. Trigger gagal saat receipt membatalkan semua perubahan termasuk entri dan audit |
| T18 | Lulus | Backup terhalang, rollback DDL, migrasi berulang, sidik data lama, restore terpisah, login dan replay. Snapshot V2.1 juga diuji setelah pembayaran |
| T19 | Lulus | Bebas Rp390.000 lalu Rp330.000 |
| T20 | Lulus | A Rp450.000, B Rp150.000, total Rp600.000, pendapatan dan belanja nol |

Pemetaan kode uji terdapat di test.ts, regression.ts, finance.test.ts, smoke.mjs dan tests/local.mjs. T03 dan T17 memodelkan tab berbeda sebagai permintaan HTTP dengan keadaan atau versi sama. T05 memeriksa lebar dan batas kontrol melalui DOM Edge, bukan audit pembaca layar atau pengujian perangkat fisik. T07 memeriksa isi CSV tanpa menjalankan aplikasi spreadsheet.

## Pengukuran lokal

Satu proses server, satu browser, satu wallet, transaksi sintetis tanggal sama dengan pemasukan dan pengeluaran bergantian. Pengukuran memakai performance.now dan P95 nearest rank. Halaman awal setelah setup termasuk scrypt sampai saldo tampak, satu pengamatan 1.043 ms. Pemuatan ulang Beranda P95 157 ms dari 10 sampel. GET /api/state dengan pencarian dan halaman berbeda pada cache hangat P95 10 ms dari 40 sampel. POST /api/save transaksi pemasukan baru termasuk respons JSON P95 356 ms dari 20 sampel. Target 1 detik API dan 3 detik dashboard tercapai untuk sampel ini. Tidak mengukur P95 ekspor, semua rute atau beban banyak rencana.

## Batas verifikasi

SQLite node:sqlite masih memberi peringatan eksperimental. Tidak menguji Telegram nyata, data pemilik, pemulihan produksi, kegagalan listrik atau beban multiproses berkelanjutan. Salinan uji dihapus setelah pemeriksaan. Jalankan perintah di atas untuk mengulang bukti. Panduan penerapan berada di [README](../../README.md).
