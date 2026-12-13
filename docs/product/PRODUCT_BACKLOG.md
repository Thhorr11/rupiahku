# Product backlog

APFT · Draf untuk ditinjau · [PRD 1.0.0](PRD.md) · 13 Desember 2026

Urutan kerja mengikuti dependensi. Angka pada kolom Prasyarat merujuk nomor PB. Sprint, dependensi dan bukti berikut merupakan usulan. Semua item berstatus belum diverifikasi. Gunakan [roadmap](ROADMAP.md) dan [kasus uji](../testing/TEST_CASES.md) saat memilih pekerjaan.

| ID | Pekerjaan | Prioritas | Poin | Sprint | Prasyarat | Bukti selesai |
|---|---|---|---:|---:|---|---|
| PB-001 | Finalisasi kebutuhan produk | Must | 3 | 0 | — | OQ prioritas tinggi punya pemilik dan status |
| PB-002 | System architecture design | Must | 5 | 0 | 01 | Alur tulis dan kegagalan disepakati |
| PB-003 | Database ERD | Must | 5 | 0 | 02 | Kardinalitas transfer diuji di rancangan |
| PB-004 | Technical spike free tier | Must | 3 | 0 | 02 | Catat bukti kuota, biaya dan akses pada domain gratis |
| PB-005 | Repository initialization | Must | 2 | 0 | 01 | Build dan tes contoh berjalan dari checkout bersih |
| PB-006 | Cloudflare environment setup | Must | 3 | 1 | 04,05 | Binding uji terpisah dari produksi |
| PB-007 | Database migrations | Must | 5 | 1 | 03,06 | Migrasi basis kosong dan uji pemulihan berhasil |
| PB-008 | Authentication | Must | 5 | 1 | 06 | Hanya pemilik dapat membuka data |
| PB-009 | Wallet Engine | Must | 5 | 2 | 07 | Saldo awal tidak masuk pendapatan |
| PB-010 | Transaction Engine | Must | 8 | 2 | 09,15 | Debit dan kredit lolos uji saldo |
| PB-011 | Currency Parser | Must | 5 | 2 | 05 | Seluruh contoh BR dan nominal ambigu lolos |
| PB-012 | Category Engine | Must | 3 | 2 | 07 | Aturan kustom menang sesuai prioritas |
| PB-013 | Telegram webhook | Must | 5 | 3 | 08,10,11,12 | Webhook sah mencatat sekali |
| PB-014 | Telegram commands | Must | 5 | 3 | 13 | Saldo dan bantuan dapat diminta secara privat |
| PB-015 | Idempotency handling | Must | 3 | 2 | 07 | Dua permintaan paralel hanya membuat satu hasil |
| PB-016 | Transaction correction | Must | 5 | 3 | 10,14 | Edit dan undo menjaga riwayat |
| PB-017 | Wallet transfer | Must | 5 | 2 | 10 | Transfer gagal tidak meninggalkan satu sisi |
| PB-018 | Dashboard overview | Must | 5 | 4 | 08,10 | Ringkasan sama dengan ledger |
| PB-019 | Transaction history | Must | 5 | 4 | 18,16 | Input web, filter dan koreksi dapat dipakai |
| PB-020 | Financial charts | Must | 3 | 4 | 18 | Total grafik cocok dengan ringkasan |
| PB-021 | CSV export | Must | 2 | 4 | 19 | Ekspor mencakup seluruh hasil filter |
| PB-022 | Backup and restore | Must | 5 | 5 | 07 | Salinan pulih dalam lingkungan terisolasi |
| PB-023 | Security testing | Must | 5 | 5 | 19,21 | Uji penolakan akses dan sanitasi lulus |
| PB-024 | MVP deployment | Must | 3 | 5 | 22,23 | Seluruh gerbang V1 disetujui |
| PB-025 | Budget Engine | Should | 8 | 6 | 24 | Batas harian dan peringatan teruji |
| PB-026 | Savings Engine | Should | 5 | 7 | 25 | Pelepasan cadangan memulihkan saldo bebas |
| PB-027 | Debt and installment management | Should | 8 | 7 | 26 | Pembayaran sebagian mengurangi sisa |
| PB-028 | Scheduler | Should | 5 | 8 | 27 | Satu pengingat per kejadian |
| PB-029 | Purchase simulator | Should | 5 | 9 | 27 | Simulasi tidak mengubah ledger |
| PB-030 | Google Sheets backup | Should | 3 | 9 | 22,28 | Sinkron ulang tidak menggandakan baris |
| PB-031 | Workers AI integration | Should | 5 | 10 | 24 | Keluaran di luar skema ditolak |
| PB-032 | 9Router integration | Should | 5 | 11 | 34 | Klien lokal mati tidak memblokir input |
| PB-033 | Hermes Agent integration | Should | 8 | 12 | 32 | Tool tanpa izin ditolak |
| PB-034 | AI job queue | Should | 5 | 11 | 31 | Lease kedaluwarsa dapat diambil ulang |
| PB-035 | Financial forecasting | Should | 8 | 13 | 28,33 | Proyeksi menyatakan asumsi |
| PB-036 | WhatsApp integration | Could | TBD | 14 | 24 | Biaya dan persetujuan diverifikasi sebelum aktivasi |
| PB-037 | Receipt OCR | Could | TBD | 15 | 11,24 | Struk memerlukan tinjauan |
| PB-038 | Voice input | Could | TBD | 15 | 11,24 | Transkrip perlu konfirmasi |

## Cakupan pengguna

## Epic 01 — Authentication & Security

| ID | User Story | Priority |
|---|---|---|
| US-001 | Sebagai pengguna, saya ingin login secara aman agar data keuangan terlindungi. | M |
| US-002 | Sebagai pengguna, saya ingin hanya akun Telegram saya yang dapat mengakses bot. | M |
| US-003 | Sebagai pengguna, saya ingin melihat riwayat perubahan data agar aktivitas dapat ditelusuri. | S |

## Epic 02 — Transaction Management

| ID | User Story | Priority |
|---|---|---|
| US-004 | Saya ingin mencatat pengeluaran melalui pesan Telegram agar tidak perlu mengisi formulir. | M |
| US-005 | Saya ingin mencatat pemasukan agar saldo selalu diperbarui. | M |
| US-006 | Saya ingin transaksi dikategorikan otomatis agar pencatatan lebih praktis. | M |
| US-007 | Saya ingin mengedit transaksi yang salah agar data tetap akurat. | M |
| US-008 | Saya ingin membatalkan transaksi terakhir agar kesalahan dapat diperbaiki. | M |
| US-009 | Saya ingin mencatat beberapa transaksi dalam satu pesan. | S |
| US-010 | Saya ingin mencatat transaksi dari tanggal sebelumnya. | S |
| US-011 | Saya ingin mencari dan memfilter transaksi. | M |
| US-012 | Saya ingin mencatat transaksi melalui foto struk. | C |
| US-013 | Saya ingin mencatat transaksi melalui voice message. | C |

## Epic 03 — Wallet Management

| ID | User Story | Priority |
|---|---|---|
| US-014 | Saya ingin membuat beberapa wallet agar saldo dapat dipisahkan. | M |
| US-015 | Saya ingin melihat saldo setiap wallet. | M |
| US-016 | Saya ingin mencatat transfer antar-wallet tanpa dianggap sebagai pengeluaran. | M |
| US-017 | Saya ingin melakukan rekonsiliasi saldo jika terdapat perbedaan dengan saldo aktual. | S |

## Epic 04 — Budget Management

| ID | User Story | Priority |
|---|---|---|
| US-018 | Saya ingin menetapkan anggaran berdasarkan kategori. | S |
| US-019 | Saya ingin mengetahui sisa anggaran. | S |
| US-020 | Saya ingin mengetahui batas pengeluaran harian. | S |
| US-021 | Saya ingin mendapatkan peringatan ketika mendekati batas anggaran. | S |
| US-022 | Saya ingin membuat anggaran dengan periode khusus. | S |

## Epic 05 — Savings, Debt & Installment

| ID | User Story | Priority |
|---|---|---|
| US-023 | Saya ingin membuat target tabungan. | S |
| US-024 | Saya ingin melihat perkembangan target tabungan. | S |
| US-025 | Saya ingin mencatat cicilan dan jatuh tempo. | S |
| US-026 | Saya ingin mengetahui total kewajiban pembayaran. | S |
| US-027 | Saya ingin mencatat utang dan piutang. | S |
| US-028 | Saya ingin mengetahui saldo yang bebas digunakan setelah dana dicadangkan. | S |

## Epic 06 — Dashboard & Analytics

| ID | User Story | Priority |
|---|---|---|
| US-029 | Saya ingin melihat ringkasan kondisi keuangan. | M |
| US-030 | Saya ingin melihat grafik pemasukan dan pengeluaran. | M |
| US-031 | Saya ingin melihat pengeluaran berdasarkan kategori. | M |
| US-032 | Saya ingin membandingkan pengeluaran antarperiode. | S |
| US-033 | Saya ingin melihat kalender keuangan. | C |
| US-034 | Saya ingin mengekspor transaksi dalam format CSV. | M |
| US-035 | Saya ingin melakukan backup ke Google Sheets. | S |

## Epic 07 — AI Finance Assistant

| ID | User Story | Priority |
|---|---|---|
| US-036 | Saya ingin AI memahami transaksi dalam bahasa natural. | S |
| US-037 | Saya ingin menggunakan model AI melalui 9Router. | S |
| US-038 | Saya ingin Hermes menganalisis data keuangan. | S |
| US-039 | Saya ingin bertanya tentang kebiasaan pengeluaran. | S |
| US-040 | Saya ingin melakukan simulasi pembelian. | S |
| US-041 | Saya ingin memperoleh proyeksi saldo akhir bulan. | S |
| US-042 | Saya ingin sistem tetap berfungsi ketika AI tidak tersedia. | M |

## Epic 08 — Automation & Integration

| ID | User Story | Priority |
|---|---|---|
| US-043 | Saya ingin menerima laporan keuangan otomatis. | S |
| US-044 | Saya ingin mendapatkan pengingat tagihan. | S |
| US-045 | Saya ingin mencatat transaksi rutin secara terjadwal. | S |
| US-046 | Saya ingin menggunakan WhatsApp sebagai alternatif Telegram. | C |
| US-047 | Saya ingin aplikasi tetap berjalan ketika laptop mati. | M |
| US-048 | Saya ingin mengetahui status layanan aplikasi. | C |



## Refinement

Pisahkan FR-019 sebagai tugas input web dalam PB-019 dan pengelolaan kategori dalam PB-012. Masukkan FR-018, FR-025 dan riwayat audit pengguna ke sesi refinement V2. Siapkan item tersendiri untuk kalender dan status layanan sebelum Sprint 16. Pertahankan pencatatan audit internal sejak V1.

Sebelum menarik item, catat ID story dan FR, contoh berhasil dan gagal, risiko serta estimasi yang disepakati. Pecah item 13 poin. Tutup setelah tes, migrasi terkait, tinjauan keamanan, dokumentasi, demo dan penerimaan pemilik selesai.
