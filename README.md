# Rupiahku · V1.1 dan V2.1 lokal

Catat kas, transfer, tabungan, utang, piutang dan cicilan untuk satu pemilik. Buka http://127.0.0.1:4173. Tanggal transaksi menggunakan WIB. Seluruh data disimpan di komputer ini. [Spesifikasi](docs/product/PRD_LANJUTAN_RUPIAHKU.md) dan [hasil uji](docs/testing/RUPIAHKU.md).

## Instalasi dan pemeriksaan di PowerShell

Gunakan Node.js 22.23.5 atau versi kompatibel dengan node:sqlite, npm dan Edge untuk pengujian browser. Jalankan dari direktori proyek. Tidak ada perubahan dependensi atau lockfile. npm ci memasang ulang node_modules dan diperlukan hanya pada instalasi baru atau ketika dependensi perlu dipulihkan.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
node smoke.mjs
node benchmark.mjs
```

Tes memakai memori atau direktori sementara. Browser memilih port loopback terpisah. Untuk menjalankan aplikasi kosong secara terisolasi gunakan terminal baru.

```powershell
$env:TELEGRAM_ENABLED = '0'
$env:DATA_DIR = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid()))).FullName
$env:PORT = '4190'
npm.cmd start
```

Buka http://127.0.0.1:4190, buat kata sandi, lalu tambah wallet. Catat lokasi DATA_DIR jika ingin membuka lagi. Hentikan server sendiri dengan Ctrl+C. Jangan gunakan folder sementara untuk data pribadi tetap. Jika port sibuk, periksa alamat yang berjalan atau ganti PORT secara eksplisit. Skrip dev membangun ulang sebelum start.

## Menerapkan versi baru pada data lama

**Langkah ini hanya untuk pemilik ketika siap.** Server menolak skema lama. Server pada direktori baru membuat basis kosong. Jangan lanjut bila folder atau nama database meragukan, atau bila layar setup muncul padahal sebelumnya sudah punya akun.

1. Simpan salinan kode versi lama. Hentikan semua penulisan termasuk polling, catat saldo per wallet dan total kategori secara privat, lalu tutup server lama. Pastikan ruang kosong cukup untuk snapshot dan simulasi. Di PowerShell baru, sesuaikan lokasi jika sebelumnya memakai DATA_DIR lain. Saat TELEGRAM_ENABLED disetel ke 0 aplikasi mengabaikan .env termasuk DATA_DIR dan PORT di dalamnya.
2. Periksa target dan buat backup. Hentikan proses penerapan jika satu perintah gagal. Salin snapshot terverifikasi ke penyimpanan privat terenkripsi terpisah.

```powershell
$env:TELEGRAM_ENABLED = '0'
$env:DATA_DIR = (Resolve-Path .\data).Path
$env:PORT = '4173'
Get-Item -LiteralPath (Join-Path $env:DATA_DIR 'finance.sqlite') -ErrorAction Stop
npm.cmd run backup
npm.cmd run simulate
```

3. Simulasi membangun salinan terpisah di backups/simulation-* dan hanya memigrasikan salinan itu. Bandingkan pada port terpisah bila diperlukan. Pertahankan terminal dengan target asli. Setelah memutuskan menerapkan, jalankan perintah berikut satu per satu.

```powershell
npm.cmd run migrate
npm.cmd start
```

4. Migrasi membuat snapshot baru sebelum mengubah skema. Masuk dengan kata sandi lama. Bandingkan saldo setiap wallet, kategori, transaksi efektif dan CSV. Rencana baru awalnya kosong. Buka akses penulisan kembali hanya jika sesuai. Untuk menjalankan ulang, gunakan DATA_DIR dan PORT yang sama lalu npm.cmd start. Tidak perlu mengulang migrasi.

## Restore tanpa menimpa data

Hentikan penulisan. Simpan backup kondisi terbaru jika bisa. Ganti nama snapshot contoh dengan lokasi terverifikasi. Gunakan folder pemulihan baru di penyimpanan privat.

```powershell
$env:TELEGRAM_ENABLED = '0'
$snapshot = (Resolve-Path '.\data\backups\NAMA-SNAPSHOT.sqlite').Path
$tujuan = Join-Path $env:LOCALAPPDATA ('Rupiahku-Restore-' + [guid]::NewGuid())
npm.cmd run restore -- "$snapshot" "$tujuan"
if ($LASTEXITCODE -ne 0) { throw 'Restore gagal' }
$env:DATA_DIR = $tujuan
$env:PORT = '4190'
```

Untuk snapshot versi 0 gunakan kode lama di salinan terisolasi dengan Telegram dinonaktifkan, atau jalankan npm.cmd run migrate pada folder hasil restore sebelum membukanya di versi baru. Snapshot versi 1 langsung dapat dibuka dengan npm.cmd start. Periksa login, wallet, transaksi, target, jadwal dan pembayaran. Untuk rollback, pertahankan basis bermasalah terpisah. Identifikasi transaksi setelah waktu snapshot dari riwayat dan audit salinan terbaru. Cocokkan ID permintaan, versi, pembatalan dan saldo sebelum mencatat kembali efek yang hilang satu kali di salinan. Jangan memutar ulang pesan Telegram atau menggabungkan file SQLite/WAL. Jika belum cocok, tahan penulisan dan pertahankan kedua salinan. Gunakan DATA_DIR hasil pemulihan hanya setelah rekonsiliasi.

## Demo dan keputusan produk

- Beranda memisahkan periode arus dari batas saldo bebas. Batas awal akhir bulan WIB, termasuk tunggakan. Saldo awal dihitung sekali. Semua wallet dianggap likuid.
- Di Rencana buat tabungan dan sisihkan dari wallet. Lepas mengembalikan dana bebas. Gunakan dana mencatat belanja. Contoh kas Rp1.000.000, tabungan Rp200.000, utang jatuh tempo Rp150.000 dengan cadangan Rp100.000 dan piutang Rp300.000 menghasilkan bebas Rp650.000.
- Pilih Utang atau Piutang. Untuk kewajiban lama pilih saldo sudah mencakup transaksi. Untuk perpindahan baru pilih wallet. Pokok masuk arus pembiayaan. Bunga dan biaya menjadi arus biasa. Piutang yang belum diterima tidak menambah kas.
- Cicilan membagi komponen secara bulanan, selisih di periode terakhir. Tinjau jadwal sebelum konfirmasi. Satu aksi membayar satu tagihan. Urutan bawaan biaya, bunga, pokok. Lihat dampak di pratinjau. Untuk koreksi, batalkan di sumber dengan alasan lalu catat pengganti. Tidak ada debit otomatis.
- Catat dan Transaksi mempertahankan edit, pembatalan dan filter. CSV mengekspor semua halaman sesuai filter dengan angka asli. Gunakan Analitik untuk memeriksa pembiayaan dan perubahan kas.

## Privasi dan batas operasi

Sesi memori berakhir saat logout, restart atau 12 jam. Password memakai scrypt. Tidak ada reset email. Aplikasi tidak mengenkripsi SQLite, backup, simulasi atau CSV. Lindungi folder dengan hak akses Windows dan enkripsi perangkat. Tombol sembunyikan nominal hanya mengubah tampilan. Jangan bagikan file atau membuka port ke jaringan. Backup manual belum terjadwal.

Telegram bawaan mati. Hanya jika pemilik sengaja mengaktifkan, gunakan TELEGRAM_ENABLED=1 bersama TELEGRAM_BOT_TOKEN dan OWNER_TELEGRAM_ID numerik melalui lingkungan atau .env privat. Gunakan bot khusus tanpa webhook atau polling lain. Setelah bind sukses, polling dapat memproses antrean privat pemilik. Contoh masukan Nasi goreng 10k, Gaji masuk 2.5jt dan /saldo. Gunakan web untuk koreksi, rencana dan transaksi khusus.

Tidak ada koneksi bank, deployment, AI, anggaran, notifikasi eksternal, bunga berjalan atau biaya transfer otomatis. Kontrak lokal aktual tersedia di [API](docs/api/API_SPECIFICATION.md). Desain APFT lama juga memuat usulan di luar versi lokal ini.
