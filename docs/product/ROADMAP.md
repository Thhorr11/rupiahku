# Roadmap dan keputusan rilis

APFT · Draf untuk ditinjau · [PRD 1.0.0](PRD.md) · 13 Desember 2026

Mulai dari satu alur lengkap pada V1. Pemilik mengevaluasi hasil setiap sprint dan menyesuaikan [backlog](PRODUCT_BACKLOG.md) dengan kapasitas aktual.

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

## Keputusan sebelum implementasi

| Waktu | Hal yang perlu disepakati | Bukti |
|---|---|---|
| Sprint 0 | OQ-001–009, 013, 021–023, 025–027, 029 | Prototipe akses, contoh ledger, pilihan wallet dan kalender, rencana pemulihan serta kapasitas |
| Sebelum V2 | OQ-010–012, 020, 030 | Jadwal WIB, ambang dan izin salinan sekunder |
| Sebelum V3 | OQ-014–018, 024, 028 | Uji kompatibilitas, retensi, persetujuan data dan batas kuota |
| Sebelum V4 | OQ-019 | Bukti kelayakan dan persetujuan kanal |

Catat hasil, tanggal dan penanggung jawab di log keputusan. Untuk keputusan lintas modul gunakan format [ADR-001](../decisions/ADR-001.md). Tunda fitur opsional bila bukti belum tersedia.

## 22. Release Criteria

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

Jika tidak ada transaksi aktual yang diketahui, tandai cakupan sebagai belum dapat dihitung. Untuk selisih, periksa transaksi terlewat, salah tanggal dan duplikasi sebelum menambah fitur.
