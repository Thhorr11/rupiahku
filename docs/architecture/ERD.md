# Diagram relasi data

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## V1 · Buku transaksi

```mermaid
erDiagram
  REQUEST ||--o{ REVISION : menghasilkan
  TX ||--|{ REVISION : memiliki
  REVISION ||--o{ ENTRY : memuat
  WALLET ||--o{ ENTRY : menerima
  CATEGORY o|--o{ REVISION : mengelompokkan
  CATEGORY ||--o{ RULE : dipilih
  REQUEST ||--o{ AUDIT : merekam
  REQUEST {
    text id PK
    text channel
    text idem_key
    text payload_hash
  }
  TX {
    text id PK
    int current_version
    text related_tx_id FK
  }
  REVISION {
    text tx_id PK,FK
    int version PK
    text request_id FK
    text category_id FK
    text kind
    text business_date
    text state
  }
  ENTRY {
    text tx_id PK,FK
    int version PK,FK
    int line PK
    text wallet_id FK
    int delta_idr
  }
  WALLET {
    text id PK
    text name
  }
  CATEGORY {
    text id PK
    text name
  }
  RULE {
    text id PK
    text category_id FK
    text phrase
  }
  AUDIT {
    text id PK
    text request_id FK
    text action
  }
```

TX menunjuk versi efektif miliknya. Pasangan tx_id dan version pada ENTRY harus merujuk satu REVISION yang sama. Dua entri transfer berada dalam satu revisi. Relasi opsional TX ke TX dipakai untuk biaya atau refund. REQUEST tanpa revisi dapat merekam perubahan kategori.

## V2–V3 · Perencanaan dan pekerjaan

```mermaid
erDiagram
  CATEGORY ||--o{ BUDGET : membatasi
  WALLET ||--o{ RESERVE : menyediakan
  GOAL o|--o{ RESERVE : menampung
  OBLIGATION ||--|{ DUE : dijadwalkan
  DUE o|--o{ RESERVE : didanai
  DUE ||--o{ PAYMENT : menerima
  REVISION ||--o{ PAYMENT : membayar
  SCHEDULE ||--o{ OCCURRENCE : memicu
  OCCURRENCE ||--o{ DELIVERY : mengirim
  REQUEST ||--o{ AI_JOB : meminta
```

RESERVE terkait tepat satu GOAL atau DUE. PAYMENT memecah satu pembayaran ke satu atau beberapa tagihan. Hitung hanya pembayaran dari revisi efektif. AI_JOB boleh berakhir tanpa perubahan keuangan. Detail kunci ada di [kamus data](DATABASE_DESIGN.md).

## Relasi lokal V2.1

```mermaid
erDiagram
  audit ||--o| receipt : hasil
  audit ||--o| revision : mencatat
  revision ||--o{ entry : mengubah
  wallet ||--o{ entry : menerima
  audit ||--o| plan : membuat
  plan ||--o{ receipt : riwayat
  plan ||--o{ due : menjadwalkan
  due ||--o{ payment : dibayar
  wallet ||--o{ payment : sumber
  revision ||--o| payment : kas
  wallet ||--o{ reserve_event : mengikat
  plan o|--o{ reserve_event : tabungan
  due o|--o{ reserve_event : tagihan
```

Tepat satu FK tujuan terisi pada reserve_event. plan memakai satu jenis tetap. Lihat migration.ts untuk batasan lengkap.
