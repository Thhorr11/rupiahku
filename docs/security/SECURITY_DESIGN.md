# Desain keamanan dan privasi

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Batas akses

Aset utama mencakup ledger, identitas pemilik, token integrasi, audit dan backup. Terapkan satu pemilik tanpa pendaftaran publik. Semua komunikasi eksternal menggunakan HTTPS.

| Pelaku | Diizinkan | Pembatasan |
|---|---|---|
| Pemilik web | Melihat dan mengubah data sendiri | Validasi sesi dan identitas di backend untuk setiap rute privat |
| Telegram | Mengirim update ke satu rute | Rahasia webhook, akun pemilik dan chat privat wajib cocok |
| Penjadwal | Menjalankan tugas yang diaktifkan | Hanya identitas layanan internal |
| Klien AI | Mengambil pekerjaan dan menyerahkan hasil | Kredensial perangkat, lease dan lingkup pekerjaan |
| Operator backup | Membuat atau memulihkan salinan | Pisahkan akses baca ekspor dari hak pemulihan produksi |

## Kontrol dan bukti

| Risiko PRD | Kontrol usulan | Verifikasi |
|---|---|---|
| R-012 akses tanpa izin | Untuk token identitas verifikasi tanda tangan, penerbit, audience, masa berlaku dan subjek pemilik. Tolak saat tidak dapat diverifikasi | Sesi kedaluwarsa, identitas lain dan akses langsung API tidak menampilkan data |
| R-005 replay | Periksa rahasia webhook, ID numerik pengirim dan private chat termasuk callback. Ikat draf ke pemilik dan versi | Dua update identik menghasilkan satu commit |
| R-011 kebocoran | Secret store per lingkungan, hak minimum, pemindaian repository dan artefak build | Build klien dan log bebas rahasia |
| R-006 input keliru | Validasi skema ketat, kueri berparameter, batas ukuran dan laju per kanal | Input invalid ditolak sebelum tulis |
| R-019 dan R-020 | Daftar tool terbatas, persetujuan per penyedia, minimisasi data | Model tidak dapat membaca database atau mengeksekusi instruksi pesan |
| R-004 dan R-021 | Backup terenkripsi di lokasi terpisah dengan kunci pemulihan terjaga | Pemulihan terisolasi dan rekonsiliasi berhasil |

## Web dan ekspor

Batasi origin ke frontend yang disetujui. Gunakan cookie Secure, HttpOnly dan SameSite yang sesuai topologi, validasi origin dan token CSRF untuk mutasi berbasis cookie. Terapkan no-store untuk respons finansial, escape teks saat render dan larang halaman privat dimuat dalam frame asing. Jika autentikasi gagal, jangan menyediakan tautan pintas tanpa verifikasi.

Pada CSV, kutip dan escape kolom dengan benar. Untuk teks pengguna yang diawali karakter formula setelah spasi atau karakter kontrol, tambahkan apostrof sebelum teks. Uji hasil dengan aplikasi spreadsheet sasaran. Pertahankan nilai numerik yang berasal dari sistem.

## Audit, retensi dan insiden

Pisahkan audit perubahan bisnis dari log operasional. Log hanya berisi ID korelasi acak, status, kode kejadian, durasi dan kanal. Hindari nominal, deskripsi, token, header sesi dan isi pesan. Batasi audit kepada pemilik. Usulan awal menghapus teks mentah sesudah ekstraksi, mempertahankan referensi deduplikasi bersama transaksi dan membersihkan draf kedaluwarsa setiap hari. Sepakati retensi backup dan AI sebelum aktivasi.

Jika token bocor, hentikan integrasi terkait, cabut dan ganti token, perbarui konfigurasi dan verifikasi token lama ditolak. Tinjau jejak perubahan sejak waktu paparan. Jika integritas diragukan, bekukan penulisan dan ikuti [prosedur pemulihan](../operations/DEPLOYMENT_GUIDE.md). Catat dampak, perbaikan dan persetujuan pembukaan kembali.

## Kontrol lokal yang diterapkan

Loopback HTTP, Host localhost atau 127.0.0.1 dengan port tepat, pemeriksaan Origin ketat dan tipe JSON untuk semua POST, cookie HttpOnly SameSite Strict, CSP dan no-store. Tidak ada TLS, cookie Secure atau token CSRF terpisah di HTTP lokal. Perlindungan CSRF memakai pemeriksaan Origin, JSON wajib dan SameSite. Setup memakai INSERT OR IGNORE. Login merotasi sid. Sesi memori maksimum 12 jam. Batas enam percobaan login per menit dan 120 permintaan save termasuk preview per menit per proses.

Audit SQLite memuat data bisnis privat. Log operasional tidak mencetak payload. Server hanya menyajikan index dan bundel JS/CSS Vite. CSV menetralkan awalan formula dan mengutip teks. Telegram memakai polling privat setelah bind dan aktivasi eksplisit. Tes menonaktifkan integrasi. File SQLite dan snapshot tidak terenkripsi oleh aplikasi. Lihat README untuk batasan akses dan rollback.
