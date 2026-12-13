# Desain database dan integritas ledger

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Kamus data V1

Gunakan nama tabel huruf kecil sesuai [ERD](ERD.md). ID berupa teks unik yang dibuat server. Gunakan integer rupiah bertanda untuk perubahan saldo, tanggal bisnis YYYY-MM-DD dan waktu UTC untuk created_at. Semua kolom wajib kecuali yang ditandai opsional.

| Tabel | Kolom dan batasan tambahan |
|---|---|
| wallet | id, name unik setelah normalisasi, active, liquid, created_at. Arsipkan bila pernah dipakai |
| category | id, name, kind, active. Unik per jenis dan nama |
| rule | id, category_id, phrase, priority, active. Indeks pada phrase dan priority |
| settings | Satu baris pemilik, default_wallet_id opsional, period_start_day 1–31, timezone |
| request | id, channel, idem_key, payload_hash, status, result_ref opsional, created_at. Unik (channel, idem_key) dalam instalasi satu pemilik |
| tx | id, current_version positif, related_tx_id opsional. Larang tautan ke diri sendiri |
| revision | PK (tx_id, version), request_id, kind, state posted atau void, business_date, category_id opsional, description, note opsional, created_at |
| entry | PK (tx_id, version, line), FK gabungan ke revision, wallet_id, delta_idr integer bukan nol |
| audit | id, request_id, actor, action, target_id, version opsional, reason opsional, created_at. Hanya tambah |
| draft | id, owner_ref, normalized_fields, expires_at, state, expected_version opsional. Sekali pakai |

## Penulisan atomik

1. Normalisasi payload dan buat hash. Klaim kunci unik request. Jika konflik, hentikan batch dan baca hasil lama. Hash berbeda menghasilkan konflik. Jangan memeriksa versi transaksi sebelum menangani replay sukses.
2. Buat tx atau naikkan current_version hanya jika sama dengan versi yang diharapkan. Jadikan nol baris yang berubah sebagai kegagalan seluruh batch, misalnya lewat pemeriksaan constraint di database. Uji dukungan mekanisme ini pada spike. Cegah dua konfirmasi memakai draf yang sama.
3. Tambah revisi lengkap dan semua entri. Income bernilai positif, expense negatif. Transfer harus memiliki dua wallet berbeda dan dua perubahan berjumlah nol. Biaya memakai tx terkait dalam batch yang sama. Revisi void tanpa entri. Void transfer juga membatalkan biaya terkait.
4. Validasi bentuk lintas baris dan versi efektif sebelum commit. Tulis audit, referensi hasil dan status selesai dalam batch yang sama. Batalkan semuanya jika satu syarat gagal. Uji dua penulis bersamaan termasuk pengecekan saldo negatif terhadap keadaan saat commit.

## Kueri referensi saldo

```sql
WITH effective AS (
  SELECT e.wallet_id, e.delta_idr
  FROM tx t
  JOIN revision r ON r.tx_id = t.id AND r.version = t.current_version
  JOIN entry e ON e.tx_id = r.tx_id AND e.version = r.version
  WHERE r.state = 'posted'
)
SELECT w.id, COALESCE(SUM(e.delta_idr), 0) AS balance_idr
FROM wallet w LEFT JOIN effective e ON e.wallet_id = w.id
GROUP BY w.id;
```

Untuk arus periode, batasi business_date ke [from, to), kelompokkan menurut kind dan kategori. Keluarkan opening, adjustment, transfer dan pokok dari pendapatan serta belanja biasa. Hitung transaksi dari revisi, bukan jumlah baris entry. Indeks usulan pada revision(business_date, tx_id, version), entry(wallet_id, tx_id, version) dan audit(target_id, created_at).

## Ekstensi dan migrasi

- V2 menggunakan budget(category_id, start, end_exclusive, limit_idr), goal(target_idr), reserve(wallet_id, goal_id atau due_id, amount_idr), obligation(direction, principal_idr), due(obligation_id, date, total_idr) dan payment(due_id, tx_id, version, principal_idr, interest_idr, fee_idr). Beri id unik pada tiap entitas. Cegah pembayaran melebihi sisa dan alokasi melebihi dana.
- Unikkan occurrence(schedule_id, due_at) dan delivery(occurrence_id, channel). Gunakan jadwal khusus ambang dengan identitas anggaran, periode dan persentase. V3 menambah ai_job sesuai [spesifikasi agen](../ai/AGENT_SPECIFICATION.md).
- Urutkan migrasi berdasarkan versi. Tambah tabel induk dahulu, aktifkan integritas referensial, isi data lama bertahap, lalu validasi entri yatim, jumlah versi aktif dan saldo per wallet. Tunda penghapusan kolom sampai versi sebelumnya tidak diperlukan. Uji dari basis kosong dan salinan versi sebelumnya.

## Skema lokal aktual · user_version 1

Versi 0 adalah skema aktif lama dengan ID integer, config, wallet.opening, category.keywords, audit, revision, entry dan view current. Kueri referensi rancangan sebelumnya tidak dipakai langsung. Gunakan wallet.opening + COALESCE(SUM(entry.delta efektif),0) untuk tiap wallet. JOIN current USING(id,version) memilih revisi terakhir. Revisi void berpayload NULL tanpa entri.

Migrasi aditif 0 → 1 di migration.ts menambah plan (saving/debt/credit), due unik per plan dan nomor, payment dengan FK revisi, reserve_event dengan XOR tujuan, receipt berisi hasil per audit. ID plan dan pembayaran berasal dari audit.seq. payment.cancel dan reserve_event.reversal unik. Versi induk naik pada setiap aksi. Bukti koreksi tersimpan pada command audit dan alasan pembatalan pembayaran. Jadwal baru tidak disimpulkan dari transaksi lama.

Pemeriksaan snapshot membaca transaksi konsisten, membandingkan SHA-256 atas isi tabel terurut, view current, saldo wallet serta arus kategori, dan memeriksa integrity_check serta foreign_key_check. Migrasi memeriksa sidik data lama di dalam transaksi sebelum dan sesudah DDL. Versi berikutnya ditolak. Sesi hanya di memori. [Panduan pemulihan](../../README.md).
