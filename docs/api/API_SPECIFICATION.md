# Kontrak API HTTP

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Konvensi V1

Semua rute web memakai prefiks `/api/v1`, HTTPS dan sesi pemilik yang diverifikasi backend. Gunakan JSON UTF-8, kecuali unduhan CSV. Kirim `Idempotency-Key` unik per mutasi, gunakan kembali saat retry. Untuk sesi cookie sertakan `X-CSRF-Token`. Tolak properti tak dikenal. ID adalah string opak. Contoh menggunakan ID singkat.

Respons sukses tunggal berbentuk `{"data":{...}}`, daftar berbentuk `{"data":[],"nextCursor":null}`. GET dan PATCH mengembalikan 200, pembuatan 201. Replay identik memberi hasil semula. Konflik kunci dengan payload berbeda memberi 409.

## Operasi pemilik

| Metode dan jalur | Parameter atau body | Hasil |
|---|---|---|
| GET /me | — | Identitas minimal dan preferensi |
| PATCH /settings | defaultWalletId, periodStartDay opsional | Pengaturan efektif |
| GET /wallets | active opsional | id, name, balanceIdr, active, liquid |
| POST /wallets | name, openingIdr ≥ 0, liquid | Wallet dan saldo setelah pembukaan |
| PATCH /wallets/{id} | name, active atau liquid | Wallet terkini |
| GET /categories | kind opsional | Kategori dan rules |
| POST /categories | name, kind | Kategori baru |
| PATCH /categories/{id} | name atau active | Kategori terkini |
| PUT /categories/{id}/rules | rules berupa daftar phrase dan priority | Seluruh aturan pengganti untuk kategori itu |
| POST /transactions | Payload transaksi di bawah | Transaksi efektif |
| GET /transactions | Filter, cursor, limit 1–100, default 25 | Urutan tanggal lalu ID menurun |
| GET /transactions/{id} | — | Detail, version dan state |
| PATCH /transactions/{id} | expectedVersion dan kolom yang berubah | Versi baru, jenis tetap |
| POST /transactions/{id}/void | expectedVersion, reason | Revisi void dan ID biaya terdampak |
| POST /drafts/{id}/confirm | expectedVersion bila mengoreksi | Hasil setelah validasi ulang |
| GET /summary | from, to, walletId opsional | Saldo kini, incomeIdr, expenseIdr, daily, byCategory |
| GET /transactions.csv | Filter tanpa paginasi | Seluruh transaksi efektif sesuai filter |

Filter bersama mencakup from inklusif, to eksklusif, walletId, categoryId, kind dan q untuk deskripsi. Tanggal YYYY-MM-DD dalam WIB. Gunakan periode berjalan bila tanggal tidak diberikan. Tolak rentang terbalik atau hanya satu batas. Kursor terikat filter. Satu transfer muncul sekali pada CSV dengan kolom id, date, kind, amountIdr, walletId, destinationWalletId, categoryId, description.

## Contoh pencatatan

```http
POST /api/v1/transactions HTTP/1.1
Content-Type: application/json
Idempotency-Key: web-971
X-CSRF-Token: <token-sesi>

{"kind":"expense","amountIdr":10000,"walletId":"cash","categoryId":"food","date":"2026-12-13","description":"Nasi goreng","note":"Sarapan"}
```

```json
{"data":{"id":"t1","version":1,"state":"posted","kind":"expense","amountIdr":10000,"walletId":"cash","categoryId":"food","date":"2026-12-13","description":"Nasi goreng","note":"Sarapan"}}
```

Wajibkan kind, amountIdr integer positif aman, walletId dan description pada form web. Jenis income atau expense boleh memakai categoryId dan note. Tanpa tanggal gunakan hari ini WIB. Transfer memakai rute yang sama dan wajib menyebut tujuan berbeda. feeIdr opsional menghasilkan expense terpisah jika positif.

```json
{"kind":"transfer","walletId":"cash","destinationWalletId":"bank","amountIdr":50000,"description":"Setor tunai"}
```

Koreksi melalui PATCH /transactions/t1 dengan `{"expectedVersion":1,"amountIdr":12000}` menghasilkan version 2. Permintaan baru memakai versi lama ditolak. Jika perlu konfirmasi saldo negatif, kirim 202 dengan data berisi draftId, expiresAt dan dampak. Konfirmasi memakai kunci baru. Draf kedaluwarsa memberi 410.

## Kesalahan

```json
{"error":{"code":"VERSION_CONFLICT","message":"Transaksi sudah berubah. Muat ulang sebelum mengedit.","requestId":"r7","retryable":false}}
```

| Status | Kode contoh | Tindakan klien |
|---|---|---|
| 400 / 422 | INVALID_JSON / INVALID_AMOUNT | Perbaiki format atau nilai |
| 401 / 403 | SESSION_REQUIRED / FORBIDDEN | Login ulang atau hentikan |
| 404 / 410 | NOT_FOUND / DRAFT_EXPIRED | Muat ulang data |
| 409 | VERSION_CONFLICT / KEY_REUSED | Cocokkan versi atau payload |
| 429 | RATE_LIMITED | Tunggu sesuai Retry-After |
| 503 | STORAGE_UNAVAILABLE | Periksa riwayat dan ulangi dengan kunci semula |

## Webhook dan pengembangan lanjutan

`POST /webhooks/telegram` menggunakan rahasia webhook, update_id, message.from.id, message.chat.type dan message.text. Periksa [kebijakan akses](../security/SECURITY_DESIGN.md) termasuk saat callback. Gunakan kunci bot dan update_id. Tolak rahasia salah dengan 403. Untuk pengirim tanpa izin, abaikan isi dan akui penerimaan dengan 200 tanpa data. Balas 200 setelah hasil tersimpan atau klarifikasi ditangani. Saat penyimpanan gagal, berikan status sementara 503 dan informasi kegagalan tanpa klaim sukses.

V2 mengusulkan GET /budgets, GET /obligations dan POST /simulations dengan amountIdr serta tanggal akhir rencana. Simulasi hanya membaca data. V3 memakai [kontrak pekerjaan lokal](../ai/AGENT_SPECIFICATION.md) yang terpisah dari sesi web. Seluruh rute lanjutan nonaktif di V1.

## Kontrak yang berjalan di loopback · V1.1 dan V2.1

Semua POST membutuhkan Origin sama persis dengan http://Host serta Content-Type application/json. Batas 16 KiB. GET /api/status hanya memberi setup dan active. POST /api/login menerima setup boolean dan password 10–128 karakter. POST /api/logout menerima objek kosong. Selain status dan login, semua API membutuhkan sid aktif.

| Rute | Respons |
|---|---|
| GET /api/state | wallets, categories, primary, today, items, count, total, income, expense, inflow, outflow, net, days, byCat, planning |
| GET /api/export | CSV UTF-8 seluruh halaman filter, satu baris per komponen tidak nol |
| GET /api/planning | kas, saldo bebas, cadangan, tagihan, piutang, dana wallet dan daftar plans |
| GET /api/planning/:id | Detail termasuk dues, records dan history |
| GET /api/transaction/:id | item terakhir yang pernah aktif dan voided |
| POST /api/save | State dan result dengan seq, id, version, impact untuk tulisan baru, replay untuk pengulangan, preview untuk simulasi |

Query state dan export menerima month YYYY-MM atau kosong, q, wallet, category, kind (income, expense, transfer, financing), page berbasis nol dan through YYYY-MM-DD. Periode memfilter laporan, filter lain memfilter daftar. Maksimum 25 transaksi per halaman. Export mengabaikan page. Planning menerima through inklusif.

Kirim key UUID unik dan command sesuai domain.ts. Gunakan kembali key serta payload persis sama saat respons hilang. preview true mengeksekusi dan melakukan rollback. Klien rencana mengirim expectedSeq hasil preview saat konfirmasi. Konflik harus ditinjau ulang. Contoh pembayaran manual berikut membutuhkan data sintetis yang cocok.

```json
{"key":"9df3b403-02ea-4677-9fdf-38184056e65e","command":{"action":"payment.record","plan":2,"expectedVersion":3,"due":42,"wallet":1,"date":"2026-12-13","amount":136000,"parts":{"principal":130000,"interest":6000,"fee":0}}}
```

| action | Isian |
|---|---|
| wallet, default, category, rules | name dan opening, id wallet, name dan keywords, atau id kategori dan keywords |
| create, edit, void | kind, amount, wallet, date, description serta category atau to. edit juga id dan version. void cukup id dan version |
| goal.create, goal.update, goal.archive | name, amount, deadline dan note opsional. Arsip cukup referensi induk |
| reserve.allocate, reserve.release | wallet, amount, due khusus utang |
| goal.spend, goal.reverse | wallet, amount, date, category untuk belanja. transaction dan reason untuk pembalikan |
| obligation.create | name, kind debt/credit, mode existing/cash, wallet hanya saat cash, date, amount, first, periods 1–120, interest, fee, note dan schedule opsional |
| obligation.update, obligation.cancel | name, note dan schedule opsional untuk ubah. reason untuk batal |
| payment.record, payment.void | due, wallet, date, amount, parts opsional untuk bayar. payment dan reason untuk batal |

Semua aksi rencana selain pembuatan membutuhkan plan dan expectedVersion. schedule memuat date, principal, interest dan fee per baris. Nominal positif maksimal 10¹⁴ per masukan utama. Bunga dan biaya boleh nol.

Kesalahan JSON memuat code dan error. 400 BAD_JSON atau VALIDATION, 401 UNAUTHORIZED, 403 HOST atau ORIGIN, 409 KEY_REUSED atau VERSION_CONFLICT, 413 BODY_LIMIT, 415 CONTENT_TYPE, 422 termasuk INSUFFICIENT_UNRESERVED_FUNDS, OVERPAYMENT dan NEGATIVE_BALANCE, 429 RATE_LIMIT, 503 TEMPORARY. Untuk saldo negatif tinjau details.impact lalu kirim details.token sebagai proof di luar command dalam dua menit. confirm saja tidak cukup.
