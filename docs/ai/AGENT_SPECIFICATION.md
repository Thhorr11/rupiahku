# Spesifikasi agen dan pekerjaan lokal

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Wewenang Hermes

Agen memilih operasi baca yang sudah diizinkan backend untuk pekerjaan aktif. Backend menetapkan pemilik, periode maksimum dan batas panggilan. Periksa izin pada setiap panggilan. Teks deskripsi, pesan dan keluaran model diperlakukan sebagai data.

| Tool | Argumen | Hasil yang dibatasi |
|---|---|---|
| get_summary | from, to | Agregat periode dan ID bukti |
| get_category_totals | from, to | Alias kategori dan total |
| simulate_purchase | amountIdr, horizon | Saldo bebas dan estimasi sesudah pembelian |
| get_forecast | horizon | Metrik, tanggal acuan dan asumsi |

Semua operasi lain ditolak. Agen tidak memegang kredensial database, token bot, akses berkas umum atau kemampuan mengubah ledger. Usulan transaksi hanya membuka draf di aplikasi pemilik.

## Skema kandidat parser

```json
{"intent":"expense","amountIdr":10000,"description":"Nasi goreng","categoryAlias":"food","date":null,"needsClarification":false}
```

Wajibkan tepat enam properti tersebut. intent harus income atau expense, amountIdr integer positif aman, description teks 1–160 karakter, categoryAlias alias aktif atau null, date tanggal valid atau null, needsClarification boolean. Cocokkan nominal dengan teks, tolak angka yang tidak didukung input. Bila nilai wajib tidak diketahui, kembalikan sinyal terpisah `{"intent":"clarify"}`. Jangan menebak nominal. Tanggal null mengikuti waktu pesan WIB.

Untuk analisis, terima hanya daftar ID bukti, kode templat yang disetujui dan ID asumsi. Backend memverifikasi bahwa semua ID berasal dari pekerjaan yang sama dan merender angka sendiri. Tolak angka bebas dan instruksi tersisip.

## Protokol usulan V3

1. Backend membuat ai_job dengan id, request_id, task, scope, state, expires_at, attempts dan payload minimum. Satu pekerjaan per pasangan request_id dan task.
2. Klien laptop membuka HTTPS keluar ke POST /internal/ai/jobs/claim dengan kredensial khusus perangkat. Klaim atomik mengubah queued menjadi leased. Respons 204 jika kosong, atau 200 berisi jobId, leaseToken, leaseUntil, task dan payload.
3. POST /internal/ai/jobs/{id}/tools menerima nama dan argumen dengan token lease. Validasi lingkup sebelum memanggil fungsi domain.
4. POST /internal/ai/jobs/{id}/result menerima hasil terstruktur dengan token lease. Hanya lease aktif boleh menyelesaikan pekerjaan. Simpan hash hasil untuk replay identik. Tolak hasil berbeda atau lease lama dengan 409.
5. Usulan awal lease 60 detik, maksimal tiga percobaan dan masa hidup pekerjaan sepuluh menit. Setelah lease putus, antrekan ulang selama batas masih cukup. Akhiri dengan succeeded, failed, expired atau cancelled. Hapus payload setelah selesai sesuai kebijakan retensi.

Cabut izin untuk membatalkan pekerjaan tertunda dan menolak hasil terlambat. Jika laptop mati, berikan hasil deterministik yang tersedia. Uji token salah, klaim bersamaan, hasil ganda, prompt berisi permintaan penghapusan dan kegagalan adaptor sesuai [rencana uji](../testing/TEST_PLAN.md).
