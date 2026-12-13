# Spesifikasi kebutuhan perangkat lunak

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

Sistem melayani satu pemilik melalui Telegram privat dan dashboard. Semua nominal dalam IDR. Waktu bisnis mengikuti Asia/Jakarta. Transfer hanya mencatat pergerakan antar-wallet. Integrasi bank dan pembayaran aktual di luar cakupan.

## Alokasi rilis dan verifikasi

| Rilis | Kebutuhan | Cara verifikasi |
|---|---|---|
| V1 | Semua M termasuk FR-019, FR-058 dan FR-070 | AC-001–010, AC-016, AC-018–020 dan tes tambahan V1 |
| V2 | FR-018, 025, 030–042, 049–050, 052, 062–066, 069 | AC-011–015 dan tes tambahan V2 |
| V3 | FR-051, 053–057, 059–061 | AC-017, ulang AC-016 dan uji pembatasan agen |
| V4 | FR-071–073 bersyarat | Uji persetujuan, biaya dan tinjauan input |

M wajib, S diutamakan setelah MVP, C opsional. Nomor rentang memakai awalan yang sama. Lihat [aturan](BUSINESS_RULES.md), [kontrak API](../api/API_SPECIFICATION.md) dan [rencana uji](../testing/TEST_PLAN.md).

## Perilaku lintas kanal

1. Verifikasi identitas sebelum memuat data. Terapkan validasi domain yang sama pada input web, bot dan usulan AI.
2. Bila nilai belum pasti, tampilkan draf dan minta rincian. Pembatalan draf tidak memengaruhi saldo.
3. Simpan perubahan dan bukti audit sebagai satu kesatuan. Hasil yang belum diketahui perlu diperiksa ulang dengan kunci semula.
4. Tampilkan versi efektif yang sama di riwayat, ringkasan, grafik dan CSV. Sediakan akses riwayat perubahan melalui jalur terlindungi.

## 12.1 Authentication & Security

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | Sistem harus menyediakan autentikasi dashboard. | M |
| FR-002 | Sistem harus memvalidasi Telegram User ID dan private chat. | M |
| FR-003 | Sistem harus menolak pengguna yang tidak terotorisasi. | M |
| FR-004 | Sistem harus memvalidasi keaslian webhook. | M |
| FR-005 | Sistem harus mencatat aktivitas perubahan data penting. | M |

## 12.2 Transaction Engine

| ID | Requirement | Priority |
|---|---|---|
| FR-006 | Sistem harus menerima pesan transaksi dari Telegram. | M |
| FR-007 | Sistem harus mengenali nominal dalam format k, rb, ribu, jt, juta, dan Rupiah. | M |
| FR-008 | Sistem harus mendukung pemasukan dan pengeluaran. | M |
| FR-009 | Sistem harus mengekstrak deskripsi transaksi. | M |
| FR-010 | Sistem harus melakukan kategorisasi berbasis aturan. | M |
| FR-011 | Sistem harus mendukung tanggal transaksi. | M |
| FR-012 | Sistem harus menyimpan transaksi ke database. | M |
| FR-013 | Sistem harus memberikan konfirmasi setelah penyimpanan berhasil. | M |
| FR-014 | Sistem harus mencegah transaksi duplikat akibat webhook retry. | M |
| FR-015 | Sistem harus mendukung koreksi transaksi. | M |
| FR-016 | Sistem harus mendukung pembatalan transaksi. | M |
| FR-017 | Sistem harus meminta klarifikasi apabila nominal ambigu. | M |
| FR-018 | Sistem harus mendukung beberapa transaksi dalam satu pesan. | S |
| FR-019 | Sistem harus mendukung pencatatan transaksi melalui dashboard. | M |

## 12.3 Wallet Management

| ID | Requirement | Priority |
|---|---|---|
| FR-020 | Sistem harus mendukung pembuatan wallet. | M |
| FR-021 | Sistem harus mendukung saldo awal wallet. | M |
| FR-022 | Sistem harus menghitung saldo berdasarkan ledger transaksi. | M |
| FR-023 | Sistem harus mendukung transfer antar-wallet. | M |
| FR-024 | Sistem harus membedakan transfer dari pemasukan dan pengeluaran. | M |
| FR-025 | Sistem harus mendukung penyesuaian saldo dengan audit trail. | S |

## 12.4 Category Management

| ID | Requirement | Priority |
|---|---|---|
| FR-026 | Sistem harus menyediakan kategori default. | M |
| FR-027 | Sistem harus mendukung kategori kustom. | M |
| FR-028 | Sistem harus mendukung perubahan kategori transaksi. | M |
| FR-029 | Sistem harus mendukung aturan kategorisasi berdasarkan kata kunci. | M |

## 12.5 Budget Management

| ID | Requirement | Priority |
|---|---|---|
| FR-030 | Sistem harus mendukung anggaran berdasarkan kategori. | S |
| FR-031 | Sistem harus mendukung periode anggaran kustom. | S |
| FR-032 | Sistem harus menghitung penggunaan anggaran. | S |
| FR-033 | Sistem harus menghitung sisa anggaran. | S |
| FR-034 | Sistem harus menghitung rekomendasi batas pengeluaran harian. | S |
| FR-035 | Sistem harus mengirim peringatan berdasarkan threshold anggaran. | S |

## 12.6 Savings, Debt & Installment

| ID | Requirement | Priority |
|---|---|---|
| FR-036 | Sistem harus mendukung target tabungan. | S |
| FR-037 | Sistem harus menghitung perkembangan target tabungan. | S |
| FR-038 | Sistem harus mendukung pencatatan utang dan piutang. | S |
| FR-039 | Sistem harus mendukung pencatatan cicilan. | S |
| FR-040 | Sistem harus menghitung sisa kewajiban cicilan. | S |
| FR-041 | Sistem harus menyimpan tanggal jatuh tempo. | S |
| FR-042 | Sistem harus mendukung alokasi dana cadangan. | S |

## 12.7 Dashboard & Analytics

| ID | Requirement | Priority |
|---|---|---|
| FR-043 | Sistem harus menampilkan total saldo. | M |
| FR-044 | Sistem harus menampilkan pemasukan dan pengeluaran berdasarkan periode. | M |
| FR-045 | Sistem harus menampilkan riwayat transaksi. | M |
| FR-046 | Sistem harus menyediakan pencarian dan filter. | M |
| FR-047 | Sistem harus menampilkan grafik arus kas. | M |
| FR-048 | Sistem harus menampilkan distribusi pengeluaran berdasarkan kategori. | M |
| FR-049 | Sistem harus menampilkan penggunaan anggaran. | S |
| FR-050 | Sistem harus mendukung perbandingan antarperiode. | S |
| FR-051 | Sistem harus menampilkan proyeksi saldo. | S |
| FR-052 | Sistem harus mendukung simulasi pembelian. | S |

## 12.8 AI Integration

| ID | Requirement | Priority |
|---|---|---|
| FR-053 | Sistem harus mendukung AI sebagai parser tambahan. | S |
| FR-054 | Sistem harus memvalidasi output AI menggunakan schema terstruktur. | S |
| FR-055 | Sistem harus mendukung integrasi 9Router. | S |
| FR-056 | Sistem harus mendukung integrasi Hermes Agent. | S |
| FR-057 | Sistem harus membatasi akses AI melalui API terotorisasi. | S |
| FR-058 | Sistem harus menyediakan fallback ketika AI tidak tersedia. | M |
| FR-059 | Sistem harus mendukung antrean pekerjaan AI lokal. | S |
| FR-060 | Sistem harus memisahkan analisis AI dari perhitungan finansial deterministik. | S |
| FR-061 | Sistem harus meminta konfirmasi sebelum AI menjalankan perubahan data berisiko. | S |

## 12.9 Scheduler & Notification

| ID | Requirement | Priority |
|---|---|---|
| FR-062 | Sistem harus mendukung laporan harian otomatis. | S |
| FR-063 | Sistem harus mendukung laporan mingguan dan bulanan. | S |
| FR-064 | Sistem harus mendukung pengingat jatuh tempo. | S |
| FR-065 | Sistem harus mendukung transaksi berulang. | S |
| FR-066 | Sistem harus mencegah pengiriman notifikasi duplikat. | S |

## 12.10 Backup & External Integration

| ID | Requirement | Priority |
|---|---|---|
| FR-067 | Sistem harus mendukung export CSV. | M |
| FR-068 | Sistem harus mendukung backup database yang dapat dipulihkan. | M |
| FR-069 | Sistem harus mendukung sinkronisasi backup ke Google Sheets. | S |
| FR-070 | Sistem harus mendukung proses pemulihan data. | M |
| FR-071 | Sistem dapat mendukung WhatsApp Cloud API jika memenuhi batas biaya. | C |
| FR-072 | Sistem dapat mendukung pemrosesan foto struk. | C |
| FR-073 | Sistem dapat mendukung pemrosesan pesan suara. | C |

---

## 13. Non-Functional Requirements

## 13.1 Performance

| ID | Requirement | Proposed Target |
|---|---|---|
| NFR-001 | Waktu pemrosesan transaksi sederhana | P95 ≤ 3 detik |
| NFR-002 | Respons API non-AI | P95 ≤ 1 detik |
| NFR-003 | Initial dashboard loading | ≤ 3 detik pada kondisi jaringan normal |
| NFR-004 | Respons AI | Target ≤ 30 detik atau diproses asynchronous |
| NFR-005 | Kapasitas data | Minimal 50.000 transaksi |

Target performa akan divalidasi melalui pengujian dan tidak merupakan jaminan layanan cloud.

## 13.2 Availability & Reliability

| ID | Requirement | Target |
|---|---|---|
| NFR-006 | Fungsi utama tersedia tanpa laptop menyala | Required |
| NFR-007 | Target ketersediaan fungsi utama | ≥ 99% per bulan |
| NFR-008 | Pencegahan transaksi duplikat akibat retry | 100% pada test cases |
| NFR-009 | Recovery Point Objective | Maksimal 24 jam |
| NFR-010 | Recovery Time Objective | Maksimal 4 jam sebagai target |
| NFR-011 | Ketergantungan terhadap AI | Tidak wajib untuk fungsi utama |

## 13.3 Security

| ID | Requirement |
|---|---|
| NFR-012 | Seluruh komunikasi eksternal menggunakan HTTPS. |
| NFR-013 | Token dan API key disimpan menggunakan secret management. |
| NFR-014 | Data keuangan tidak boleh terekspos melalui endpoint publik. |
| NFR-015 | Sistem menerapkan input validation dan rate limiting. |
| NFR-016 | Sistem menerapkan least privilege untuk integrasi AI. |
| NFR-017 | Data sensitif tidak boleh dicatat pada application logs. |
| NFR-018 | Sistem menerapkan autentikasi pada dashboard dan private API. |
| NFR-019 | Database tidak boleh dapat diakses langsung oleh AI agent. |
| NFR-020 | Backup harus memiliki perlindungan akses. |

## 13.4 Usability

| ID | Requirement |
|---|---|
| NFR-021 | Dashboard harus responsif pada smartphone dan desktop. |
| NFR-022 | Transaksi sederhana dapat dicatat melalui satu pesan. |
| NFR-023 | Sistem menggunakan format mata uang Rupiah. |
| NFR-024 | Sistem menggunakan bahasa Indonesia sebagai bahasa utama. |
| NFR-025 | Pesan kesalahan harus mudah dipahami. |
| NFR-026 | Sistem menyediakan navigasi yang konsisten. |
| NFR-027 | Antarmuka mengutamakan keterbacaan informasi finansial. |

## 13.5 Maintainability

| ID | Requirement |
|---|---|
| NFR-028 | Source code menggunakan arsitektur modular. |
| NFR-029 | Business logic dipisahkan dari presentation layer. |
| NFR-030 | Database schema dikelola melalui migrations. |
| NFR-031 | Source code menggunakan version control. |
| NFR-032 | Financial calculation memiliki automated tests. |
| NFR-033 | API dan prosedur deployment terdokumentasi. |
| NFR-034 | Perubahan fitur tidak boleh merusak fungsi utama. |

## 13.6 Cost Efficiency

| ID | Requirement |
|---|---|
| NFR-035 | Target biaya operasional adalah Rp0/bulan. |
| NFR-036 | Sistem harus menggunakan free tier jika memungkinkan. |
| NFR-037 | Sistem tidak boleh melakukan upgrade berbayar otomatis. |
| NFR-038 | AI request harus dibatasi berdasarkan kuota. |
| NFR-039 | Fitur opsional harus dapat dinonaktifkan ketika kuota habis. |

---
