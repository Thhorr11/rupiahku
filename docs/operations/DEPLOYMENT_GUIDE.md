> Untuk versi lokal satu pemilik V1.1 dan V2.1, gunakan [prosedur PowerShell, simulasi, backup dan pemulihan](../../README.md). Rancangan deployment berikut tidak dijalankan dalam pembaruan ini.

# Panduan deployment dan pemulihan

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Prasyarat rilis

Panduan ini untuk implementasi yang direncanakan. Paket dokumentasi belum menyertakan aplikasi, workflow atau migrasi. Nama konfigurasi di bawah merupakan usulan. Sebelum produksi, dokumentasikan hasil spike PB-004 untuk hostname gratis, autentikasi, batas Workers dan D1, penyimpanan backup serta biaya. Hentikan rilis jika ada biaya tanpa persetujuan.

| Konfigurasi | Lokasi | Pemeriksaan |
|---|---|---|
| DB | Binding database pada backend | ID staging berbeda dari produksi |
| OWNER_SUBJECT, ACCESS_ISSUER, ACCESS_AUDIENCE | Konfigurasi backend privat | Identitas sesuai lingkungan |
| APP_ORIGIN, TIMEZONE | Konfigurasi backend | Origin tepat dan Asia/Jakarta |
| TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, OWNER_TELEGRAM_ID | Secret store backend | Bot uji terpisah, callback privat |
| BACKUP_DESTINATION, BACKUP_KEY | Lokasi privat dan pengelola kunci | Uji dekripsi memakai jalur pemulihan |
| AI_ENABLED, SHEETS_ENABLED, WHATSAPP_ENABLED | Flag backend | Semua mati untuk V1 |

## Urutan staging ke produksi

1. Buat lingkungan terpisah untuk development, staging dan produksi. Catat pemilik, target database, versi skema dan commit. Siapkan bot uji serta data sintetis.
2. Di CI, checkout commit bertanda, pasang dependensi pnpm berdasarkan lockfile, jalankan pemeriksaan tipe, Vitest, pemindaian secret dan build frontend serta Worker. Simpan artefak berdasarkan hash commit. Blokir promosi jika ada kegagalan.
3. Konfigurasikan autentikasi privat untuk web dan API. Sediakan hanya jalur webhook untuk Telegram dengan pemeriksaan tersendiri. Uji identitas salah langsung ke backend.
4. Jalankan migrasi berurutan di staging menggunakan konfigurasi Wrangler untuk target yang diperiksa. Isi kategori awal sekali. Deploy Worker lalu frontend. Daftarkan URL HTTPS /webhooks/telegram dan rahasia khusus bot melalui sarana privat.
5. Jalankan [kasus uji](../testing/TEST_CASES.md) V1, uji pemulihan dan ukur kuota. Catat versi, hasil dan persetujuan pemilik. Jangan gunakan data produksi dalam pengujian rutin.
6. Sebelum perubahan produksi, pastikan backup terkini dapat dibaca. Bekukan mutasi bila migrasi tidak kompatibel. Periksa ulang ID target. Ulangi migrasi serta promosi artefak yang lolos. Aktifkan webhook produksi terakhir.
7. Verifikasi login, penolakan akses anonim, pembacaan saldo, status webhook dan jadwal backup. Lakukan pencatatan nyata pertama bersama pemilik dan bandingkan detail di dashboard. Hindari entri uji pada ledger pribadi.

## Backup dan pemulihan

Target kehilangan data maksimal 24 jam dan waktu pulih maksimal empat jam. Usulan ekspor setiap 12 jam memberi waktu mengulang sebelum batas 24 jam. Jalankan dari cloud. Retensi awal tujuh hari menunggu keputusan OQ-021.

1. Buat snapshot konsisten skema dan isi, termasuk revisi, entri, kategori, aturan, audit serta kunci deduplikasi. Simpan waktu snapshot UTC, versi, jumlah baris, saldo per wallet dan checksum dalam manifest terlindungi. Enkripsi dan simpan di lokasi terpisah. Verifikasi checksum dan keterbacaan sebelum merotasi salinan lama.
2. Jika ekspor gagal, beri tahu pemilik dan ulangi. Eskalasi saat umur salinan valid mencapai 18 jam. Catat pelanggaran bila melebihi 24 jam. Sheets dan CSV tidak cukup untuk pemulihan lengkap.
3. Saat insiden, catat waktu mulai, hentikan mutasi dan pengiriman terjadwal, pertahankan salinan keadaan bermasalah. Pilih snapshot sehat sebelum insiden. Verifikasi checksum dan dekripsi di lingkungan terisolasi.
4. Pulihkan ke database baru tanpa webhook atau notifikasi aktif. Periksa versi, jumlah baris, referensi yatim, pasangan transfer, saldo, audit dan replay kunci lama. Bandingkan dengan manifest. Jika gagal, pertahankan isolasi dan evaluasi snapshot sebelumnya.
5. Rekonsiliasi selisih setelah snapshot bersama pemilik sebelum memutar ulang update tertunda. Alihkan binding setelah persetujuan, uji baca, aktifkan penulisan lalu scheduler. Ukur waktu hingga layanan pulih dan laporkan selisih yang belum terjelaskan.

## Rollback dan pemantauan

Jika terjadi selisih saldo, akses tak sah atau duplikasi, hentikan mutasi. Untuk regresi aplikasi dengan skema kompatibel, kembalikan artefak sebelumnya dan jalankan uji singkat. Jika skema tidak kompatibel, gunakan migrasi perbaikan yang diuji atau pulihkan ke target baru. Pertahankan transaksi sah setelah deployment.

Pantau kesalahan, P95, umur backup, keterlambatan pekerjaan dan pemakaian kuota harian. Tinjau biaya serta ketersediaan bulanan. Matikan adaptor opsional sebelum mencapai batas gratis. Uji pemulihan setiap perubahan skema dan secara berkala. Catat waktu, versi, operator, hasil dan tindakan perbaikan.
