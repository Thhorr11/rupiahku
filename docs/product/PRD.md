# PRODUCT REQUIREMENTS DOCUMENT
## AI Personal Finance Tracker

### Document Information

| Attribute | Description |
|---|---|
| Project Name | AI Personal Finance Tracker |
| Project Code | APFT |
| Document Version | 1.0.0 |
| Document Status | Draft — Proposed |
| Document Date | 13 Desember 2026 |
| Product Owner | Project Owner |
| Development Methodology | Agile |
| Development Framework | Lightweight Scrum |
| Prioritization Method | MoSCoW |
| Product Type | Personal Finance Management System |
| Deployment Model | Hybrid Serverless |
| Target Platform | Web, Telegram, WhatsApp |
| Target User | Single User |
| Operational Budget | Rp0/bulan |
| Currency | Indonesian Rupiah (IDR) |
| Timezone | Asia/Jakarta (UTC+7) |

---

# 01. Product Overview

## 1.1 Product Description

AI Personal Finance Tracker merupakan aplikasi pengelolaan keuangan pribadi berbasis web dan conversational interface yang dirancang untuk mempermudah pencatatan, pemantauan, analisis, dan perencanaan keuangan sehari-hari.

Aplikasi memungkinkan pengguna mencatat transaksi menggunakan bahasa natural melalui Telegram atau WhatsApp tanpa harus membuka dashboard maupun mengisi formulir secara manual.

Data transaksi diproses melalui Transaction Engine, divalidasi, dikategorikan, dan disimpan ke dalam database terpusat.

Aplikasi menyediakan web dashboard untuk menampilkan kondisi keuangan, riwayat transaksi, anggaran, tabungan, utang, piutang, cicilan, serta proyeksi arus kas.

Integrasi Artificial Intelligence melalui Cloudflare Workers AI, 9Router, dan Hermes Agent memungkinkan aplikasi berkembang menjadi asisten keuangan pribadi yang mampu memahami konteks, melakukan analisis, dan membantu pengguna merencanakan keuangan.

## 1.2 Product Architecture

```text
                    USER
                      │
            ┌─────────┼─────────┐
            │         │         │
         Telegram  WhatsApp   Web App
            │         │         │
            └─────────┼─────────┘
                      │
              API Gateway & Auth
                      │
                 Backend API
                      │
              Transaction Engine
                      │
       ┌──────────────┼──────────────┐
       │              │              │
  Smart Parser   Category Engine   Validation
       │              │              │
       └──────────────┼──────────────┘
                      │
       ┌──────────────┼──────────────┐
       │              │              │
 Budget Engine  Savings Engine  Debt Engine
       │              │              │
       └──────────────┼──────────────┘
                      │
               Central Database
                      │
       ┌──────────────┼──────────────┐
       │              │              │
   Analytics      Scheduler       Backup
       │              │              │
 Web Dashboard  Notifications  Google Sheets

             AI Integration Layer
                      │
       ┌──────────────┼──────────────┐
       │              │              │
   Workers AI      9Router      Hermes Agent
     (Cloud)       (Local)         (Local)
```

## 1.3 Core Product Principles

- Zero Cost First.
- Mobile First.
- Cloud First.
- Single User First.
- Privacy by Design.
- Database as Single Source of Truth.
- AI Optional, Not AI Dependent.
- Modular Architecture.
- Automation First.
- Simplicity over Complexity.
- Incremental Development.

---

# 02. Background

Pengelolaan keuangan pribadi membutuhkan pencatatan transaksi yang konsisten dan akurat. Namun, pencatatan secara manual melalui spreadsheet atau aplikasi konvensional sering membutuhkan beberapa tahapan yang menyebabkan pengguna menunda atau melewatkan pencatatan.

Pengguna memiliki kebutuhan untuk mengelola beberapa aspek keuangan, antara lain:

- Pemasukan bulanan.
- Pengeluaran kebutuhan sehari-hari.
- Anggaran makanan dan transportasi.
- Pengeluaran hiburan dan belanja.
- Tabungan pribadi.
- Cicilan aktif.
- Utang dan piutang.
- Perencanaan pembelian barang.
- Evaluasi kondisi keuangan.

Kondisi awal yang menjadi referensi pengembangan:

| Financial Context | Reference |
|---|---|
| Pemasukan bulanan | Rp2.500.000 |
| Pengeluaran bulanan | Rp1.500.000–Rp2.000.000 |
| Anggaran makan | Rp500.000 untuk 18 hari |
| Cicilan aktif | Sekitar Rp136.000/bulan |
| Kebutuhan pencatatan | Harian |
| Budget operasional aplikasi | Rp0/bulan |

Nilai tersebut merupakan referensi kebutuhan awal dan bukan nilai tetap yang ditanamkan dalam source code.

Pengguna membutuhkan sistem yang dapat diakses melalui aplikasi komunikasi sehari-hari, beroperasi tanpa ketergantungan terhadap laptop pribadi, serta tidak menimbulkan biaya langganan tambahan.

---

# 03. Problem Statement

## 3.1 Primary Problem

Pengguna belum memiliki sistem pencatatan keuangan yang praktis, terpusat, otomatis, dan sesuai dengan kebutuhan pengelolaan keuangan pribadi.

## 3.2 Identified Problems

| ID | Problem | Impact |
|---|---|---|
| P-01 | Pencatatan transaksi membutuhkan input manual | Transaksi berpotensi tidak tercatat |
| P-02 | Tidak mengetahui kondisi saldo secara cepat | Kesulitan menentukan kemampuan belanja |
| P-03 | Tidak memiliki monitoring anggaran real-time | Risiko melebihi anggaran |
| P-04 | Cicilan dan tagihan tidak terpantau secara sistematis | Risiko keterlambatan pembayaran |
| P-05 | Data keuangan tersebar | Sulit melakukan evaluasi |
| P-06 | Tidak memiliki proyeksi arus kas | Sulit merencanakan pengeluaran |
| P-07 | Aplikasi konvensional memiliki keterbatasan kustomisasi | Kebutuhan spesifik tidak terpenuhi |
| P-08 | Layanan keuangan tertentu membutuhkan langganan | Menambah pengeluaran |
| P-09 | AI lokal tidak selalu tersedia | Risiko gangguan pencatatan jika terlalu bergantung pada AI |

## 3.3 Problem Hypothesis

Apabila pengguna dapat mencatat transaksi melalui pesan singkat pada aplikasi komunikasi yang digunakan sehari-hari, maka hambatan pencatatan akan berkurang dan konsistensi pengelolaan keuangan berpotensi meningkat.

Hipotesis tersebut akan dievaluasi melalui penggunaan aktual setelah MVP dirilis.

---

# 04. Product Vision

## 4.1 Vision Statement

Membangun asisten keuangan pribadi yang praktis, aman, cerdas, dan mudah diakses untuk membantu pengguna memahami, mengendalikan, serta merencanakan kondisi keuangan secara berkelanjutan tanpa biaya operasional rutin.

## 4.2 Long-Term Vision

Produk berkembang melalui empat tingkat kematangan:

| Level | Product Evolution | Capability |
|---|---|---|
| Level 1 | Finance Tracker | Pencatatan dan monitoring |
| Level 2 | Smart Finance Tracker | Budgeting dan automasi |
| Level 3 | AI Finance Assistant | Analisis dan interaksi natural |
| Level 4 | Personal Finance Intelligence | Proyeksi dan dukungan perencanaan |

## 4.3 Value Proposition

**Record effortlessly, understand clearly, and spend consciously.**

Pengguna cukup mengirim pesan, sementara sistem menangani pencatatan, pengelompokan, perhitungan, visualisasi, dan pelaporan keuangan.

---

# 05. Goals & Objectives

## 5.1 Product Goals

| ID | Goal | Target |
|---|---|---|
| G-01 | Mempermudah pencatatan transaksi | Maksimal satu pesan untuk transaksi sederhana |
| G-02 | Meningkatkan konsistensi pencatatan | Minimal 90% transaksi yang diketahui tercatat |
| G-03 | Menyediakan informasi keuangan terpusat | Satu database utama |
| G-04 | Mempermudah monitoring anggaran | Informasi anggaran dapat diakses setiap saat |
| G-05 | Mengurangi risiko pengeluaran berlebihan | Peringatan berdasarkan batas anggaran |
| G-06 | Menyediakan dukungan perencanaan keuangan | Simulasi pembelian dan proyeksi saldo |
| G-07 | Menekan biaya operasional | Rp0/bulan |
| G-08 | Menjaga aksesibilitas sistem | Fungsi utama tidak bergantung pada laptop |
| G-09 | Menjamin integritas data | Tidak ada transaksi duplikat akibat retry |
| G-10 | Mendukung pengembangan berkelanjutan | Arsitektur modular |

## 5.2 MVP Objectives

Minimum Viable Product harus memungkinkan pengguna:

1. Mencatat pemasukan dan pengeluaran melalui Telegram.
2. Melihat saldo setiap wallet.
3. Melihat riwayat transaksi melalui website.
4. Mengoreksi dan membatalkan transaksi.
5. Melakukan transfer antar-wallet.
6. Melihat ringkasan keuangan.
7. Mengelola kategori transaksi.
8. Mengakses aplikasi tanpa laptop menyala.
9. Menggunakan fungsi utama tanpa AI.
10. Menyimpan data secara aman.

---

# 06. Non-Goals

Produk tidak ditujukan untuk:

- Menjadi aplikasi perbankan.
- Menyimpan kredensial rekening bank.
- Melakukan transfer uang secara langsung.
- Mengakses rekening bank tanpa otorisasi.
- Menjadi payment gateway.
- Menyediakan layanan pinjaman.
- Melakukan trading atau investasi otomatis.
- Menjadi sistem akuntansi perusahaan.
- Mendukung multi-user pada tahap awal.
- Menjadi aplikasi SaaS komersial.
- Menyediakan aplikasi Android atau iOS native pada tahap awal.
- Menggantikan penasihat keuangan profesional.
- Menggunakan infrastruktur berbayar tanpa persetujuan Product Owner.
- Menjamin AI lokal tersedia ketika laptop mati.
- Menggunakan Google Sheets sebagai database utama.

---

# 07. Target Users

## 7.1 Primary User

Pengguna individu yang ingin mengelola keuangan pribadi secara praktis menggunakan Telegram dan web dashboard.

## 7.2 User Characteristics

| Attribute | Description |
|---|---|
| User Type | Individual |
| Number of Users | 1 |
| Age Group | Young Adult |
| Occupation | Mahasiswa |
| Financial Pattern | Pemasukan bulanan |
| Technical Literacy | Intermediate |
| Device | Smartphone dan laptop |
| Primary Interface | Telegram |
| Secondary Interface | Web Dashboard |
| Preferred Currency | IDR |
| Budget Sensitivity | High |
| Privacy Requirement | High |

## 7.3 Future Users

Dukungan untuk pengguna tambahan dapat dipertimbangkan apabila produk berkembang, tetapi tidak termasuk dalam ruang lingkup pengembangan saat ini.

---

# 08. User Persona

## Persona 01 — The Budget-Conscious Student

| Attribute | Description |
|---|---|
| Persona Name | Personal Finance Owner |
| Age | 21 tahun |
| Occupation | Mahasiswa |
| Monthly Income | Rp2.500.000 |
| Technical Background | Memiliki pengetahuan pengembangan aplikasi |
| Financial Goal | Mengendalikan pengeluaran dan meningkatkan tabungan |
| Main Device | Smartphone |
| Secondary Device | Laptop Windows |
| Preferred Interaction | Conversational Interface |

### Motivations

- Mengetahui ke mana uang digunakan.
- Mengurangi pengeluaran yang tidak diperlukan.
- Mengelola anggaran kebutuhan sehari-hari.
- Meningkatkan jumlah tabungan.
- Merencanakan pembelian barang.
- Memanfaatkan teknologi AI yang sudah tersedia.

### Pain Points

- Tidak ingin membuka aplikasi setiap melakukan transaksi.
- Berpotensi lupa mencatat pengeluaran kecil.
- Sulit mengetahui uang yang benar-benar tersedia.
- Memiliki beberapa kewajiban pembayaran.
- Tidak ingin membayar langganan aplikasi.
- Membutuhkan sistem yang dapat disesuaikan.

### Expected Experience

Pengguna dapat mencatat transaksi dalam beberapa detik, memperoleh informasi keuangan dengan cepat, dan melihat kondisi finansial secara menyeluruh melalui dashboard.

---

# 09. User Stories

User stories menggunakan format:

**As a [user], I want [capability], so that [benefit].**

Prioritas menggunakan MoSCoW:

- M: Must Have.
- S: Should Have.
- C: Could Have.
- W: Won't Have for Current Release.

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

---

# 10. User Journey

## 10.1 Primary Journey — Record Expense

| Stage | User Action | System Action | Expected Outcome |
|---|---|---|---|
| Trigger | Melakukan pembelian makanan | Menunggu input | Pengguna ingin mencatat |
| Input | Mengirim pesan Telegram | Menerima webhook | Pesan diterima |
| Authentication | Tidak memerlukan tindakan tambahan | Memvalidasi identitas | Pengguna terotorisasi |
| Processing | Menunggu respons | Mengekstrak nominal dan deskripsi | Data terstruktur |
| Classification | Tidak memerlukan tindakan tambahan | Menentukan kategori | Kategori tersedia |
| Validation | Mengonfirmasi jika diperlukan | Memvalidasi data | Data valid |
| Persistence | Tidak memerlukan tindakan tambahan | Menyimpan transaksi | Database diperbarui |
| Feedback | Membaca balasan bot | Mengirim konfirmasi | Pengguna mengetahui hasil |
| Monitoring | Membuka dashboard | Menampilkan data terbaru | Kondisi keuangan terlihat |

### Example Input

```text
Nasi goreng sarapan 10k
```

### Example Output

```text
Transaksi berhasil dicatat.

Deskripsi : Nasi goreng
Catatan   : Sarapan
Nominal   : Rp10.000
Kategori  : Makanan
Jenis     : Pengeluaran
Wallet    : Cash

Pengeluaran hari ini: Rp10.000
```

## 10.2 Secondary Journey — Budget Monitoring

```text
User membuka Telegram
        ↓
Mengirim /budget
        ↓
Backend mengambil data anggaran
        ↓
Budget Engine menghitung penggunaan
        ↓
Bot menampilkan sisa anggaran
        ↓
User menyesuaikan pengeluaran
```

## 10.3 AI Journey — Purchase Simulation

```text
User mengirim permintaan simulasi
        ↓
Sistem mengambil saldo aktual
        ↓
Mengambil kewajiban pembayaran
        ↓
Mengambil anggaran dan dana cadangan
        ↓
Simulation Engine menghitung skenario
        ↓
AI menjelaskan hasil jika tersedia
        ↓
User menentukan keputusan
```

Simulasi tidak menghasilkan transaksi aktual.

## 10.4 Alternative Journey — AI Unavailable

```text
Pesan diterima
        ↓
Smart Parser mencoba memproses
        ↓
AI diperlukan
        ↓
AI tidak tersedia
        ↓
Sistem meminta format lebih sederhana
        ↓
User mengirim ulang atau mengonfirmasi
        ↓
Transaksi disimpan
```

---

# 11. Product Scope

## 11.1 Release Scope

| Module | V1 MVP | V2 Smart | V3 AI | V4 Advanced |
|---|:---:|:---:|:---:|:---:|
| Authentication | ✓ | ✓ | ✓ | ✓ |
| Telegram Integration | ✓ | ✓ | ✓ | ✓ |
| Transaction Engine | ✓ | ✓ | ✓ | ✓ |
| Wallet Management | ✓ | ✓ | ✓ | ✓ |
| Category Management | ✓ | ✓ | ✓ | ✓ |
| Web Dashboard | ✓ | ✓ | ✓ | ✓ |
| CSV Export | ✓ | ✓ | ✓ | ✓ |
| Budget Engine | — | ✓ | ✓ | ✓ |
| Savings Engine | — | ✓ | ✓ | ✓ |
| Debt Management | — | ✓ | ✓ | ✓ |
| Installment Engine | — | ✓ | ✓ | ✓ |
| Scheduler | — | ✓ | ✓ | ✓ |
| Google Sheets Backup | — | ✓ | ✓ | ✓ |
| Purchase Simulator | — | ✓ | ✓ | ✓ |
| Workers AI | — | — | ✓ | ✓ |
| 9Router Integration | — | — | ✓ | ✓ |
| Hermes Agent | — | — | ✓ | ✓ |
| Financial Forecast | — | — | ✓ | ✓ |
| WhatsApp Integration | — | — | — | Conditional |
| Receipt OCR | — | — | — | Optional |
| Voice Input | — | — | — | Optional |

## 11.2 MVP Definition

MVP berfokus pada pencatatan transaksi yang cepat, akurat, aman, dan dapat digunakan setiap hari tanpa biaya operasional rutin.

AI tidak menjadi persyaratan keberhasilan MVP.

## 11.3 Web Dashboard Scope

| Page | Release |
|---|---|
| Overview | V1 |
| Transactions | V1 |
| Wallets | V1 |
| Categories | V1 |
| Settings | V1 |
| Analytics | V1–V2 |
| Budgets | V2 |
| Savings | V2 |
| Installments | V2 |
| Debts | V2 |
| Reports | V2 |
| AI Assistant | V3 |
| Integrations | V3 |
| Calendar | V4 |
| System Health | V4 |

---

# 12. Functional Requirements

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

# 13. Non-Functional Requirements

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

# 14. Business Rules

## 14.1 Transaction Rules

| ID | Business Rule |
|---|---|
| BR-001 | Setiap transaksi memiliki identifier unik. |
| BR-002 | Nominal transaksi harus lebih besar dari nol. |
| BR-003 | Nominal Rupiah disimpan sebagai integer, bukan floating point. |
| BR-004 | Transaksi harus memiliki jenis, nominal, tanggal, dan wallet. |
| BR-005 | Transaksi yang ambigu tidak boleh langsung disimpan. |
| BR-006 | Pesan webhook yang sama tidak boleh menghasilkan transaksi tambahan. |
| BR-007 | Koreksi transaksi harus memiliki audit trail. |
| BR-008 | Pembatalan transaksi menggunakan mekanisme void atau reversal. |
| BR-009 | Tanggal default menggunakan waktu lokal Asia/Jakarta. |
| BR-010 | Konfirmasi berhasil hanya diberikan setelah database menyelesaikan penyimpanan. |

## 14.2 Currency Parsing Rules

| Input | Expected Value |
|---|---:|
| 10k | Rp10.000 |
| 10rb | Rp10.000 |
| 10 ribu | Rp10.000 |
| 10.000 | Rp10.000 |
| 1,5jt | Rp1.500.000 |
| 1.5jt | Rp1.500.000 |
| 2 juta | Rp2.000.000 |
| Rp25.000 | Rp25.000 |

Format nominal yang tidak dapat ditentukan secara meyakinkan harus menghasilkan permintaan klarifikasi.

## 14.3 Wallet Rules

| ID | Business Rule |
|---|---|
| BR-011 | Pemasukan meningkatkan saldo wallet. |
| BR-012 | Pengeluaran mengurangi saldo wallet. |
| BR-013 | Transfer mengurangi saldo wallet asal dan menambah saldo wallet tujuan. |
| BR-014 | Transfer antar-wallet tidak termasuk pemasukan atau pengeluaran. |
| BR-015 | Transfer harus disimpan secara atomik. |
| BR-016 | Saldo awal tidak dihitung sebagai pemasukan periode berjalan. |
| BR-017 | Penyesuaian saldo harus memiliki alasan dan audit trail. |
| BR-018 | Biaya transfer dicatat sebagai pengeluaran terpisah. |

### Balance Formula

```text
Wallet Balance =
Opening Balance
+ Income
- Expense
+ Transfer In
- Transfer Out
+ Net Adjustments
```

## 14.4 Budget Rules

| ID | Business Rule |
|---|---|
| BR-019 | Anggaran harus memiliki periode mulai dan selesai. |
| BR-020 | Anggaran dihitung berdasarkan transaksi yang memenuhi kategori dan periode. |
| BR-021 | Transfer antar-wallet tidak mengurangi anggaran. |
| BR-022 | Sistem menampilkan anggaran terlampaui jika pengeluaran melebihi batas. |
| BR-023 | Peringatan anggaran menggunakan threshold yang dapat dikonfigurasi. |
| BR-024 | Batas harian dihitung berdasarkan sisa anggaran dan sisa hari. |

### Budget Formula

```text
Remaining Budget = Budget Limit - Actual Spending

Budget Utilization =
(Actual Spending / Budget Limit) × 100%

Daily Spending Limit =
Max(0, Remaining Budget) / Remaining Days
```

Perhitungan batas harian hanya dilakukan jika masih terdapat hari aktif dalam periode anggaran.

## 14.5 Savings Rules

| ID | Business Rule |
|---|---|
| BR-025 | Alokasi tabungan tidak otomatis dianggap sebagai pengeluaran. |
| BR-026 | Target tabungan memiliki nominal target. |
| BR-027 | Dana yang dialokasikan tidak boleh dihitung dua kali. |
| BR-028 | Dana tabungan dapat dilepaskan dengan tindakan eksplisit pengguna. |

### Savings Formula

```text
Savings Progress =
(Current Allocated Savings / Target Savings) × 100%
```

## 14.6 Debt & Installment Rules

| ID | Business Rule |
|---|---|
| BR-029 | Utang dan piutang dipisahkan dari saldo wallet. |
| BR-030 | Penerimaan pokok pinjaman tidak dianggap sebagai pendapatan biasa. |
| BR-031 | Pelunasan pokok utang tidak boleh menghasilkan pencatatan pengeluaran ganda. |
| BR-032 | Pengembalian pokok piutang tidak dianggap sebagai pendapatan baru. |
| BR-033 | Bunga dan biaya dicatat secara terpisah. |
| BR-034 | Pembayaran cicilan harus memperbarui sisa kewajiban. |
| BR-035 | Jadwal cicilan tidak otomatis mengurangi saldo sebelum pembayaran dicatat. |
| BR-036 | Pembayaran sebagian harus didukung. |

## 14.7 Available Balance Rules

```text
Available Balance =
Liquid Wallet Balance
- Reserved Funds
- Unfunded Obligations Within Planning Period
```

Dana yang sudah dicadangkan untuk kewajiban tidak boleh dikurangi kembali sebagai kewajiban yang belum didanai.

Anggaran merupakan batas perencanaan, bukan pengurangan saldo otomatis.

## 14.8 AI Rules

| ID | Business Rule |
|---|---|
| BR-037 | AI tidak menjadi sumber kebenaran data keuangan. |
| BR-038 | Seluruh output AI harus divalidasi oleh backend. |
| BR-039 | AI tidak boleh mengarang transaksi, saldo, atau kewajiban. |
| BR-040 | Perhitungan finansial dilakukan oleh business logic deterministik. |
| BR-041 | AI hanya memperoleh data yang diperlukan untuk tugasnya. |
| BR-042 | AI tidak boleh melakukan penghapusan data tanpa konfirmasi. |
| BR-043 | Kegagalan AI tidak boleh menghentikan pencatatan sederhana. |
| BR-044 | Simulasi AI tidak boleh mengubah saldo aktual. |
| BR-045 | AI harus membedakan fakta, estimasi, dan asumsi. |

---

# 15. Feature Prioritization

Prioritas menggunakan metode MoSCoW dan dapat diperbarui pada setiap Sprint Review.

## 15.1 Must Have

Fitur yang diperlukan agar MVP dapat digunakan.

| Feature | Business Value |
|---|---|
| Telegram Bot | Very High |
| Authentication | Very High |
| Transaction Engine | Very High |
| Smart Parser | Very High |
| Database | Very High |
| Wallet Management | Very High |
| Transaction Correction | Very High |
| Transfer Management | High |
| Category Management | High |
| Web Dashboard | Very High |
| Transaction History | High |
| CSV Export | High |
| Backup & Restore | Very High |
| Security & Validation | Very High |
| AI-independent Operation | Very High |

## 15.2 Should Have

| Feature | Target Release |
|---|---|
| Budget Engine | V2 |
| Savings Engine | V2 |
| Installment Tracker | V2 |
| Debt & Receivable Tracker | V2 |
| Scheduler | V2 |
| Automated Reports | V2 |
| Google Sheets Backup | V2 |
| Purchase Simulator | V2 |
| Workers AI | V3 |
| 9Router Integration | V3 |
| Hermes Agent | V3 |
| Cash Flow Forecast | V3 |

## 15.3 Could Have

| Feature | Target Release |
|---|---|
| WhatsApp Integration | V4 |
| Receipt OCR | V4 |
| Voice Input | V4 |
| Financial Calendar | V4 |
| System Health Dashboard | V4 |
| Advanced AI Insights | V4 |
| Progressive Web App | V4 |

## 15.4 Won't Have

- Multi-user SaaS.
- Native mobile application.
- Automatic banking integration.
- Payment processing.
- Automatic investment execution.
- Paid infrastructure.
- Public registration.
- Complex microservices architecture.
- Kubernetes.

---

# 16. Acceptance Criteria

Acceptance criteria menggunakan Behavior-Driven Development dengan format Given–When–Then.

## AC-001 — Record Expense

Related: US-004, FR-006–FR-014.

**Given** pengguna telah terotorisasi dan memiliki default wallet.

**When** pengguna mengirim pesan `Nasi goreng sarapan 10k`.

**Then** sistem menyimpan satu transaksi pengeluaran sebesar Rp10.000, menggunakan kategori Makanan, mengurangi saldo wallet, dan mengirim konfirmasi setelah penyimpanan berhasil.

## AC-002 — Record Income

**Given** pengguna memiliki wallet aktif.

**When** pengguna mengirim pesan `Uang bulanan masuk 2.5jt`.

**Then** sistem mencatat pemasukan Rp2.500.000 dan memperbarui saldo wallet.

## AC-003 — Ambiguous Amount

**Given** pengguna mengirim pesan dengan nominal yang tidak jelas.

**When** parser tidak dapat menentukan nominal secara meyakinkan.

**Then** sistem meminta klarifikasi dan tidak membuat transaksi.

## AC-004 — Duplicate Prevention

**Given** sebuah webhook telah berhasil diproses.

**When** webhook dengan identifier yang sama diterima kembali.

**Then** sistem tidak membuat transaksi tambahan.

## AC-005 — Undo Transaction

**Given** pengguna memiliki transaksi aktif yang baru dicatat.

**When** pengguna menjalankan perintah `/undo` dan memberikan konfirmasi jika diperlukan.

**Then** sistem membatalkan transaksi, memperbarui saldo, dan menyimpan audit trail.

## AC-006 — Edit Transaction

**Given** transaksi pengeluaran Rp10.000 telah tersimpan.

**When** pengguna mengubah nominal menjadi Rp12.000.

**Then** nominal efektif transaksi menjadi Rp12.000, saldo disesuaikan sebesar Rp2.000, dan riwayat perubahan tetap tersedia.

## AC-007 — Wallet Transfer

**Given** wallet A memiliki saldo Rp500.000 dan wallet B memiliki saldo Rp100.000.

**When** pengguna mentransfer Rp50.000 dari wallet A ke wallet B tanpa biaya.

**Then** saldo wallet A menjadi Rp450.000, saldo wallet B menjadi Rp150.000, dan total saldo tetap Rp600.000.

## AC-008 — Dashboard Consistency

**Given** transaksi berhasil disimpan melalui Telegram.

**When** pengguna membuka atau memperbarui dashboard.

**Then** transaksi yang sama tersedia pada dashboard dengan nominal, kategori, dan wallet yang sesuai.

## AC-009 — Unauthorized User

**Given** Telegram User ID tidak terdaftar.

**When** pengguna tersebut mengirim perintah kepada bot.

**Then** sistem menolak permintaan tanpa mengungkapkan informasi keuangan.

## AC-010 — Laptop Offline

**Given** laptop, 9Router, dan Hermes tidak aktif.

**When** pengguna mengirim transaksi sederhana melalui Telegram.

**Then** sistem tetap dapat memproses dan menyimpan transaksi melalui infrastruktur cloud.

## AC-011 — Budget Calculation

**Given** anggaran makan sebesar Rp500.000 dan pengeluaran tercatat Rp200.000.

**When** pengguna meminta informasi anggaran.

**Then** sistem menampilkan sisa Rp300.000 dan penggunaan sebesar 40%.

## AC-012 — Budget Warning

**Given** threshold peringatan ditetapkan sebesar 80%.

**When** penggunaan anggaran pertama kali mencapai atau melewati threshold tersebut.

**Then** sistem mengirim peringatan tanpa mengirim notifikasi duplikat untuk kejadian yang sama.

## AC-013 — Installment Payment

**Given** pengguna memiliki empat cicilan tersisa sebesar Rp136.000 per cicilan.

**When** pengguna mencatat pembayaran satu cicilan penuh.

**Then** sisa cicilan menjadi tiga pembayaran dan sisa kewajiban menjadi Rp408.000, tanpa pencatatan pengeluaran ganda.

## AC-014 — Savings Allocation

**Given** saldo liquid wallet sebesar Rp1.000.000.

**When** pengguna mengalokasikan Rp300.000 sebagai dana tabungan.

**Then** total saldo tetap Rp1.000.000, dana cadangan menjadi Rp300.000, dan saldo bebas digunakan menjadi Rp700.000 jika tidak ada kewajiban lain.

## AC-015 — Purchase Simulation

**Given** saldo bebas digunakan sebesar Rp2.000.000.

**When** pengguna menjalankan simulasi pembelian Rp1.250.000.

**Then** sistem menampilkan estimasi saldo setelah pembelian sebesar Rp750.000 tanpa mengubah database transaksi aktual.

## AC-016 — AI Failure

**Given** layanan AI tidak tersedia.

**When** pengguna mengirim transaksi sederhana.

**Then** sistem menggunakan Smart Parser dan tetap menyimpan transaksi apabila data valid.

## AC-017 — AI Output Validation

**Given** AI menghasilkan data transaksi yang tidak memenuhi schema.

**When** backend memvalidasi output.

**Then** data ditolak dan pengguna diminta melakukan klarifikasi.

## AC-018 — Database Failure

**Given** database sedang tidak tersedia.

**When** pengguna mengirim transaksi.

**Then** sistem tidak mengirim konfirmasi berhasil dan memberikan informasi bahwa transaksi belum tercatat.

## AC-019 — Backup & Restore

**Given** backup database yang valid tersedia.

**When** prosedur pemulihan dijalankan pada lingkungan pengujian.

**Then** data transaksi, wallet, kategori, dan hubungan antardata dapat dipulihkan sesuai cakupan backup.

## AC-020 — Zero Cost Operation

**Given** aplikasi menggunakan layanan free tier.

**When** penggunaan mendekati atau mencapai batas kuota.

**Then** fitur opsional dibatasi atau dinonaktifkan tanpa mengaktifkan layanan berbayar secara otomatis.

Acceptance criteria tambahan untuk setiap user story wajib disusun pada Backlog Refinement sebelum story masuk ke sprint.

---

# 17. Success Metrics

## 17.1 North Star Metric

**Weekly Transaction Recording Coverage**

Persentase transaksi aktual yang berhasil dicatat dalam sistem setiap minggu.

```text
Recording Coverage =
Recorded Known Transactions
/ Total Known Actual Transactions
× 100%
```

Jumlah transaksi aktual diperoleh melalui rekonsiliasi manual terhadap riwayat rekening, e-wallet, dan catatan pengeluaran tunai.

## 17.2 Key Performance Indicators

| Metric | Target | Measurement |
|---|---|---|
| Transaction Recording Coverage | ≥ 90% | Weekly reconciliation |
| Transaction Recording Time | ≤ 10 detik | User testing |
| Simple Transaction Response | P95 ≤ 3 detik | Application metrics |
| Parser Accuracy | ≥ 98% | Labeled test dataset |
| Duplicate Transaction Rate | 0% akibat retry | Database audit |
| Unauthorized Access | 0 successful incidents | Security logs |
| Core Service Availability | ≥ 99% | Availability monitoring |
| Operational Cost | Rp0/bulan | Monthly cost review |
| Budget Calculation Accuracy | 100% pada test cases | Automated tests |
| Wallet Calculation Accuracy | 100% pada test cases | Automated tests |
| Backup Success Rate | 100% pada jadwal yang diuji | Backup logs |
| User Satisfaction | ≥ 4/5 | Monthly self-evaluation |
| Active Usage | ≥ 25 hari/bulan | Usage logs |

## 17.3 Financial Outcome Metrics

| Metric | Purpose |
|---|---|
| Monthly Savings Rate | Mengetahui proporsi pemasukan yang ditabung |
| Budget Adherence | Mengetahui kepatuhan terhadap anggaran |
| Discretionary Spending | Memantau pengeluaran non-esensial |
| Financial Runway | Memperkirakan daya tahan dana |
| Outstanding Obligations | Memantau kewajiban pembayaran |
| Monthly Net Cash Flow | Mengetahui surplus atau defisit |

Target finansial ditentukan oleh pengguna setelah baseline penggunaan tersedia. Aplikasi tidak menjamin peningkatan tabungan atau penurunan pengeluaran.

---

# 18. Constraints

## 18.1 Financial Constraints

- Budget operasional Rp0/bulan.
- Tidak menggunakan VPS berbayar.
- Tidak membeli domain pada tahap awal.
- Tidak menggunakan API AI berbayar tanpa persetujuan.
- Tidak mengaktifkan billing upgrade otomatis.

## 18.2 Technical Constraints

- 9Router berjalan pada laptop lokal.
- Hermes Agent berjalan pada laptop lokal.
- AI lokal tidak tersedia ketika laptop mati.
- Infrastruktur cloud menggunakan free tier.
- Aplikasi harus tetap berfungsi tanpa AI.
- WhatsApp hanya diintegrasikan apabila biaya dan persyaratannya sesuai.
- Sistem bergantung pada koneksi internet.

## 18.3 Development Constraints

| Constraint | Description |
|---|---|
| Team Size | Solo Developer |
| Development Method | Agile |
| Sprint Duration | 1 minggu, proposed |
| Development Capacity | Belum ditentukan |
| Release Deadline | Belum ditentukan |
| User Scale | Single User |
| Maintenance | Dilakukan Project Owner |

## 18.4 Proposed Technology Stack

| Layer | Technology |
|---|---|
| Language | TypeScript |
| Frontend | React + Vite |
| UI Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Charts | Recharts |
| Backend Framework | Hono |
| Backend Runtime | Cloudflare Workers |
| Database | Cloudflare D1 |
| ORM | Drizzle ORM |
| Schema Validation | Zod |
| Authentication | Cloudflare Access atau alternatif free tier |
| Frontend Hosting | Cloudflare Pages |
| Messaging | Telegram Bot API |
| Additional Messaging | WhatsApp Cloud API |
| Cloud AI | Cloudflare Workers AI |
| Local AI Gateway | 9Router |
| Local AI Agent | Hermes Agent |
| Scheduler | Cloudflare Cron Triggers |
| Local Integration | Authenticated outbound polling |
| Backup | Database Export dan Google Sheets |
| Version Control | Git |
| Repository | GitHub |
| CI/CD | GitHub Actions |
| Testing | Vitest dan Playwright |
| Package Manager | pnpm |
| Deployment CLI | Wrangler |

Technology stack bersifat proposed dan dapat berubah berdasarkan technical spike, kompatibilitas, serta ketentuan free tier.

---

# 19. Dependencies

| ID | Dependency | Purpose | Criticality | Alternative |
|---|---|---|---|---|
| DEP-001 | Telegram Bot API | Conversational input | High | Web input |
| DEP-002 | Cloudflare Workers | Backend runtime | Critical | Alternative serverless |
| DEP-003 | Cloudflare D1 | Primary database | Critical | SQLite-compatible database |
| DEP-004 | Cloudflare Pages | Frontend hosting | High | Workers static assets |
| DEP-005 | Cloudflare Access | Authentication | High | Alternative secure authentication |
| DEP-006 | Workers AI | Cloud AI inference | Medium | Smart Parser |
| DEP-007 | 9Router | Local AI gateway | Low | Workers AI |
| DEP-008 | Hermes Agent | Advanced analysis | Low | Deterministic reports |
| DEP-009 | Google Sheets API | Secondary backup | Low | Database export |
| DEP-010 | GitHub | Source code management | Medium | Local Git |
| DEP-011 | Cron Triggers | Scheduled tasks | Medium | Alternative scheduler |
| DEP-012 | WhatsApp Cloud API | Additional channel | Low | Telegram |
| DEP-013 | Internet Connection | System communication | High | Retry and manual recording |
| DEP-014 | Local Laptop | Local AI execution | Low | Cloud fallback |

Dependency yang bersifat opsional tidak boleh menghambat fungsi utama aplikasi.

---

# 20. Risks & Mitigation

## 20.1 Risk Assessment

| ID | Risk | Probability | Impact | Mitigation |
|---|---|---|---|---|
| R-001 | Free tier berubah | Medium | High | Monitoring kebijakan dan portable architecture |
| R-002 | Cloud quota habis | Low | High | Usage monitoring dan pembatasan fitur |
| R-003 | Database mengalami gangguan | Low | Critical | Backup, retry, dan status transaksi yang jelas |
| R-004 | Kehilangan data | Low | Critical | Backup berkala dan restore testing |
| R-005 | Telegram webhook duplikat | Medium | High | Idempotency key |
| R-006 | Parser salah membaca nominal | Medium | High | Validation dan clarification |
| R-007 | AI menghasilkan informasi tidak akurat | Medium | High | Structured output dan deterministic calculation |
| R-008 | Laptop tidak aktif | High | Low | Cloud-based core system |
| R-009 | Hermes tidak kompatibel | Medium | Medium | Technical spike dan modular adapter |
| R-010 | 9Router tidak tersedia | Medium | Low | Fallback parser atau cloud AI |
| R-011 | Token atau API key bocor | Low | Critical | Secret management dan token rotation |
| R-012 | Akses tidak sah | Low | Critical | Authentication dan authorization |
| R-013 | Scope creep | High | High | MoSCoW dan sprint backlog |
| R-014 | Overengineering | High | High | MVP-first development |
| R-015 | Pengguna tidak konsisten mencatat | Medium | High | Conversational input dan reminder |
| R-016 | Perhitungan saldo tidak akurat | Medium | Critical | Ledger-based design dan automated tests |
| R-017 | WhatsApp menimbulkan biaya | Medium | Medium | Integration gate berdasarkan biaya |
| R-018 | Notifikasi berlebihan | Medium | Low | Configurable notification preferences |
| R-019 | Prompt injection terhadap AI agent | Medium | High | Tool allowlist dan authorization |
| R-020 | Data finansial terekspos ke provider AI | Medium | High | Data minimization dan provider review |
| R-021 | Backup tidak dapat dipulihkan | Low | Critical | Periodic restore testing |
| R-022 | Proyek tidak selesai | Medium | High | Incremental releases dan retrospective |

## 20.2 Risk Management Process

Risiko dievaluasi pada setiap Sprint Review. Risiko dengan dampak Critical harus diselesaikan atau memiliki mitigasi yang dapat diterima sebelum production release.

---

# 21. Roadmap

## 21.1 Agile Development Framework

Pengembangan menggunakan pendekatan Agile dengan Scrum yang disederhanakan untuk solo developer.

### Roles

| Role | Responsibility |
|---|---|
| Product Owner | Menentukan visi, kebutuhan, dan prioritas |
| Developer | Merancang dan mengimplementasikan aplikasi |
| Quality Assurance | Melakukan pengujian dan validasi |
| Scrum Facilitator | Mengelola proses sprint dan evaluasi |
| AI Development Assistant | Membantu perencanaan, coding, debugging, dan dokumentasi |

Product Owner, Developer, QA, dan Scrum Facilitator dapat dijalankan oleh individu yang sama.

### Agile Artifacts

| Artifact | Purpose |
|---|---|
| Product Backlog | Seluruh kebutuhan produk |
| Sprint Backlog | Pekerjaan yang dipilih untuk sprint |
| Product Increment | Hasil pengembangan yang dapat digunakan |
| Definition of Ready | Kesiapan story untuk dikerjakan |
| Definition of Done | Standar penyelesaian pekerjaan |
| Burndown Chart | Monitoring progres sprint |
| Decision Log | Dokumentasi keputusan |
| Risk Register | Monitoring risiko |

### Agile Ceremonies

| Ceremony | Frequency | Suggested Duration |
|---|---|---|
| Sprint Planning | Awal sprint | 30–60 menit |
| Daily Self Check-in | Setiap hari | 5–10 menit |
| Backlog Refinement | Pertengahan sprint | 20–30 menit |
| Sprint Review | Akhir sprint | 30 menit |
| Sprint Retrospective | Akhir sprint | 15–30 menit |

## 21.2 Estimation Method

Estimasi kompleksitas menggunakan Fibonacci Story Points.

| Points | Complexity |
|---|---|
| 1 | Sangat sederhana |
| 2 | Sederhana |
| 3 | Moderat |
| 5 | Menengah |
| 8 | Kompleks |
| 13 | Sangat kompleks dan perlu dipecah |

Story Points bukan estimasi jam kerja. Velocity ditentukan berdasarkan hasil sprint aktual.

## 21.3 Definition of Ready

User story dapat masuk ke sprint apabila:

- Tujuan dan manfaatnya jelas.
- Acceptance criteria tersedia.
- Prioritas telah ditentukan.
- Dependency telah diidentifikasi.
- Risiko utama telah diketahui.
- Story dapat diselesaikan dalam satu sprint.
- Story memiliki estimasi kompleksitas.

## 21.4 Definition of Done

User story dinyatakan selesai apabila:

- Implementasi memenuhi acceptance criteria.
- Source code telah tersimpan di repository.
- Automated tests yang relevan berhasil.
- Tidak terdapat bug kritis.
- Security validation telah dilakukan.
- Database migration tersedia jika diperlukan.
- Dokumentasi diperbarui.
- Fitur dapat didemonstrasikan.
- Product Owner menerima hasilnya.

## 21.5 Release Roadmap

### Release V1 — Personal Finance Tracker

Product Goal: menyediakan sistem pencatatan keuangan yang dapat digunakan setiap hari.

| Sprint | Sprint Goal | Deliverables |
|---|---|---|
| Sprint 0 | Project foundation | PRD, architecture, ERD, repository, technical spikes |
| Sprint 1 | Infrastructure foundation | Cloudflare setup, database, authentication |
| Sprint 2 | Core financial logic | Transaction Engine, parser, wallet, categories |
| Sprint 3 | Conversational interface | Telegram webhook, bot commands, correction |
| Sprint 4 | Financial visibility | Web dashboard, charts, transaction history |
| Sprint 5 | MVP hardening | Security, backup, testing, deployment |

### Release V2 — Smart Finance Tracker

Product Goal: menyediakan budgeting, perencanaan, dan automasi keuangan.

| Sprint | Sprint Goal | Deliverables |
|---|---|---|
| Sprint 6 | Budget management | Budget Engine, custom period, threshold |
| Sprint 7 | Financial obligations | Savings, debts, installments |
| Sprint 8 | Financial automation | Scheduler, reports, reminders |
| Sprint 9 | Planning and recovery | Purchase simulator, Google Sheets backup, restore |

### Release V3 — AI Personal Finance Assistant

Product Goal: menyediakan kemampuan AI tanpa mengurangi keandalan sistem utama.

| Sprint | Sprint Goal | Deliverables |
|---|---|---|
| Sprint 10 | Cloud intelligence | Workers AI, structured parsing |
| Sprint 11 | Local AI integration | 9Router adapter, local job queue |
| Sprint 12 | Agent integration | Hermes tools, authorization, agent workflow |
| Sprint 13 | Financial intelligence | AI insights, forecasting, AI safety testing |

### Release V4 — Advanced Integration

Product Goal: meningkatkan fleksibilitas input dan pengalaman penggunaan.

| Sprint | Sprint Goal | Deliverables |
|---|---|---|
| Sprint 14 | Additional messaging | WhatsApp feasibility dan integration jika layak |
| Sprint 15 | Multimodal input | OCR dan voice input jika layak |
| Sprint 16 | Product improvement | PWA, system health, advanced analytics |

Roadmap merupakan rencana awal, bukan komitmen tanggal penyelesaian. Sprint dapat dipecah, digabung, atau diprioritaskan ulang berdasarkan kapasitas dan feedback.

## 21.6 Initial Product Backlog

| Backlog ID | Work Item | Priority | Story Points |
|---|---|---|---:|
| PB-001 | Finalisasi kebutuhan produk | Must | 3 |
| PB-002 | System architecture design | Must | 5 |
| PB-003 | Database ERD | Must | 5 |
| PB-004 | Technical spike free tier | Must | 3 |
| PB-005 | Repository initialization | Must | 2 |
| PB-006 | Cloudflare environment setup | Must | 3 |
| PB-007 | Database migrations | Must | 5 |
| PB-008 | Authentication | Must | 5 |
| PB-009 | Wallet Engine | Must | 5 |
| PB-010 | Transaction Engine | Must | 8 |
| PB-011 | Currency Parser | Must | 5 |
| PB-012 | Category Engine | Must | 3 |
| PB-013 | Telegram webhook | Must | 5 |
| PB-014 | Telegram commands | Must | 5 |
| PB-015 | Idempotency handling | Must | 3 |
| PB-016 | Transaction correction | Must | 5 |
| PB-017 | Wallet transfer | Must | 5 |
| PB-018 | Dashboard overview | Must | 5 |
| PB-019 | Transaction history | Must | 5 |
| PB-020 | Financial charts | Must | 3 |
| PB-021 | CSV export | Must | 2 |
| PB-022 | Backup and restore | Must | 5 |
| PB-023 | Security testing | Must | 5 |
| PB-024 | MVP deployment | Must | 3 |
| PB-025 | Budget Engine | Should | 8 |
| PB-026 | Savings Engine | Should | 5 |
| PB-027 | Debt and installment management | Should | 8 |
| PB-028 | Scheduler | Should | 5 |
| PB-029 | Purchase simulator | Should | 5 |
| PB-030 | Google Sheets backup | Should | 3 |
| PB-031 | Workers AI integration | Should | 5 |
| PB-032 | 9Router integration | Should | 5 |
| PB-033 | Hermes Agent integration | Should | 8 |
| PB-034 | AI job queue | Should | 5 |
| PB-035 | Financial forecasting | Should | 8 |
| PB-036 | WhatsApp integration | Could | TBD |
| PB-037 | Receipt OCR | Could | TBD |
| PB-038 | Voice input | Could | TBD |

Estimasi backlog bersifat sementara dan harus diperbarui melalui refinement.

---

# 22. Release Criteria

## 22.1 MVP Release Gate

| Criteria | Required |
|---|:---:|
| Seluruh Must Have V1 selesai | Yes |
| Acceptance criteria V1 berhasil | Yes |
| Telegram dapat mencatat transaksi | Yes |
| Dashboard dapat menampilkan data | Yes |
| Wallet balance akurat | Yes |
| Transfer tidak dihitung sebagai pengeluaran | Yes |
| Koreksi transaksi berfungsi | Yes |
| Duplicate prevention berhasil | Yes |
| Authentication berfungsi | Yes |
| Unauthorized request ditolak | Yes |
| Tidak ada secret di repository | Yes |
| Automated financial tests berhasil | Yes |
| Backup dan restore telah diuji | Yes |
| Tidak terdapat bug Critical atau High yang belum dimitigasi | Yes |
| Fungsi utama berjalan ketika laptop mati | Yes |
| Biaya operasional sesuai batas | Yes |
| Deployment documentation tersedia | Yes |
| Product Owner menyetujui release | Yes |

## 22.2 Smart Finance Release Gate

- Budget Engine menghasilkan perhitungan akurat.
- Savings dan reserved funds tidak dihitung ganda.
- Cicilan dan utang dapat diperbarui dengan benar.
- Scheduler tidak menghasilkan notifikasi duplikat.
- Simulasi pembelian tidak mengubah saldo aktual.
- Google Sheets backup tidak menjadi sumber data utama.
- Seluruh regression tests berhasil.

## 22.3 AI Release Gate

- AI output validation berfungsi.
- AI tidak memiliki akses database langsung.
- 9Router dan Hermes menggunakan akses terbatas.
- AI lokal dapat dinonaktifkan.
- Fallback tersedia ketika AI gagal.
- Prompt injection dan unauthorized tool execution telah diuji.
- AI tidak mengarang data keuangan.
- Tidak terdapat ketergantungan berbayar yang tidak disetujui.
- Pengiriman data kepada provider AI telah dievaluasi.

## 22.4 Advanced Integration Release Gate

WhatsApp, OCR, dan voice input hanya dapat dirilis apabila:

- Tidak mengganggu fungsi utama.
- Memenuhi persyaratan keamanan.
- Memiliki manfaat yang terukur.
- Memenuhi batas biaya Rp0.
- Ketentuan provider telah diverifikasi.
- Product Owner menyetujui integrasi.

## 22.5 Post-Release Evaluation

Setelah MVP dirilis, pengguna melakukan penggunaan aktual selama minimal tujuh hari sebagai periode evaluasi awal.

Evaluasi mencakup:

- Konsistensi pencatatan.
- Akurasi saldo.
- Kecepatan pencatatan.
- Kemudahan penggunaan.
- Kegagalan sistem.
- Kebutuhan fitur tambahan.
- Penggunaan kuota cloud.
- Perbaikan prioritas backlog.

---

# 23. Open Questions

Keputusan berikut perlu diselesaikan melalui Product Backlog Refinement atau Sprint 0.

| ID | Open Question | Proposed Decision | Priority |
|---|---|---|---|
| OQ-001 | Apa nama resmi aplikasi? | AI Personal Finance Tracker sebagai working title | Medium |
| OQ-002 | Apakah dashboard menggunakan dark mode atau light mode? | Mendukung keduanya | Low |
| OQ-003 | Wallet apa saja yang digunakan? | Cash, Bank, E-Wallet; dapat dikustomisasi | High |
| OQ-004 | Wallet mana yang menjadi default? | Ditentukan pengguna | High |
| OQ-005 | Bagaimana kategori default? | Food, Transport, Bills, Shopping, Health, Education, Other | High |
| OQ-006 | Apakah transaksi tanpa kategori boleh disimpan? | Ya, sebagai Uncategorized | Medium |
| OQ-007 | Apakah transaksi tanpa wallet boleh disimpan? | Gunakan default wallet atau minta klarifikasi | High |
| OQ-008 | Apakah saldo negatif diperbolehkan? | Berikan peringatan dan konfirmasi | High |
| OQ-009 | Kapan periode keuangan bulanan dimulai? | Configurable | High |
| OQ-010 | Kapan laporan harian dikirim? | Usulan pukul 21.00 WIB | Medium |
| OQ-011 | Kapan laporan mingguan dikirim? | Usulan Minggu malam | Low |
| OQ-012 | Berapa threshold budget warning? | 80% dan 100% | Medium |
| OQ-013 | Bagaimana metode autentikasi dashboard? | Cloudflare Access setelah feasibility check | High |
| OQ-014 | Bagaimana 9Router dikonfigurasi? | Technical spike | Medium |
| OQ-015 | Model AI apa yang tersedia melalui 9Router? | Technical spike | Medium |
| OQ-016 | Bagaimana Hermes Agent dijalankan? | Technical spike | Medium |
| OQ-017 | Bagaimana komunikasi cloud dengan laptop? | Authenticated outbound polling | Medium |
| OQ-018 | Berapa kuota Workers AI yang tersedia? | Verifikasi dokumentasi resmi | Medium |
| OQ-019 | Apakah WhatsApp dapat digunakan tanpa biaya? | Verifikasi kebijakan Meta | Medium |
| OQ-020 | Apakah transaksi berulang langsung dicatat? | Default sebagai pengingat atau draft | Medium |
| OQ-021 | Bagaimana strategi backup dan retensi? | Backup harian dan retensi yang dapat dikonfigurasi | High |
| OQ-022 | Berapa kapasitas development per minggu? | Ditentukan Product Owner | High |
| OQ-023 | Berapa lama durasi sprint yang ideal? | Satu minggu sebagai usulan awal | Medium |
| OQ-024 | Apakah data finansial boleh dikirim ke provider AI eksternal? | Memerlukan persetujuan pengguna | High |
| OQ-025 | Bagaimana metode pengakuan pengeluaran cicilan? | Ditentukan melalui financial ledger design | High |
| OQ-026 | Bagaimana refund dicatat? | Reversal atau transaksi terkait pengeluaran awal | High |
| OQ-027 | Bagaimana saldo awal dan data historis dimasukkan? | Manual opening balance dan import opsional | High |
| OQ-028 | Bagaimana kebijakan retensi pesan dan percakapan AI? | Data minimization dan configurable retention | Medium |
| OQ-029 | Bagaimana akses dashboard jika provider autentikasi terganggu? | Evaluasi recovery mechanism | Medium |
| OQ-030 | Apakah fitur Google Sheets Backup wajib? | Secondary backup pada V2 | Low |

---

# Document Approval

| Role | Status |
|---|---|
| Product Owner | Pending Review |
| Developer | Pending Technical Review |
| Quality Assurance | Pending Test Planning |
| Architecture | Pending Technical Spike |
| Security | Pending Security Review |

## Change Management

PRD merupakan living document yang dapat diperbarui berdasarkan:

- Feedback penggunaan.
- Sprint Review.
- Sprint Retrospective.
- Perubahan kebutuhan pengguna.
- Perubahan ketentuan layanan eksternal.
- Hasil technical spike.
- Hasil pengujian.
- Perubahan prioritas Product Backlog.

Perubahan yang memengaruhi biaya, keamanan, arsitektur utama, atau integritas data memerlukan persetujuan Product Owner.

## Final Product Statement

AI Personal Finance Tracker dikembangkan sebagai sistem pengelolaan keuangan pribadi yang mengutamakan kemudahan pencatatan, akurasi data, keamanan, biaya operasional nol, dan keberlanjutan penggunaan.

Pengembangan dilakukan secara incremental menggunakan Agile agar setiap release menghasilkan manfaat nyata sebelum fitur yang lebih kompleks ditambahkan.

Keberhasilan produk diukur berdasarkan kemampuannya membantu pengguna mencatat, memahami, mengendalikan, dan merencanakan keuangan secara konsisten, bukan berdasarkan jumlah teknologi atau fitur yang digunakan.

**End of Document — PRD Version 1.0.0**