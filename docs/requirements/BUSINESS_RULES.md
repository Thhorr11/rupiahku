# Aturan bisnis dan contoh perhitungan

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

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

## Usulan untuk keputusan yang masih terbuka

- **Nominal.** Normalisasi spasi dan huruf. Tanpa sufiks, titik hanya untuk kelompok tiga digit. Dengan sufiks, izinkan satu desimal titik atau koma dengan satu atau dua angka pecahan. Kalikan mantisa integer dengan faktor lalu bagi skala secara eksak. Tolak hasil pecahan rupiah, nol, negatif, nilai di luar rentang integer aman atau beberapa kandidat nominal. Minta klarifikasi untuk `1.000k`.
- **Klasifikasi.** Pilihan eksplisit mengalahkan aturan kata kunci. Urutkan aturan aktif menurut prioritas tertinggi lalu frasa terpanjang. Jika tetap seri dengan kategori berbeda, tawarkan pilihan. Gunakan kategori Tanpa Kategori saat tidak ada kecocokan. Minta wallet jika default belum diatur.
- **Tanggal.** Simpan tanggal bisnis secara terpisah dari waktu audit UTC. Periode mulai inklusif, akhir eksklusif dalam API. Tanggal akhir yang dipilih pengguna ikut dihitung. Untuk awal bulan 29–31, gunakan hari terakhir bila bulan lebih pendek. Hitung kembali dari tanggal konfigurasi pada bulan berikutnya.
- **Saldo.** Minta konfirmasi untuk hasil negatif. Saldo awal nol tidak perlu entri. Untuk koreksi Rp10.000 menjadi Rp12.000, ganti versi efektif sehingga saldo turun Rp2.000. Pembatalan setelah koreksi mengembalikan Rp12.000. Bedakan refund nyata dari salah input. Kaitkan refund ke pengeluaran asal, batasi total pengembalian sebesar nilai asal dan kurangi belanja pada tanggal refund. Blokir perubahan yang membuat refund melebihi nilai asal.
- **Anggaran.** Wajibkan batas positif. Untuk sisa Rp300.000 dan 11 hari termasuk hari ini, tampilkan Rp27.272 per hari dengan pembulatan ke bawah. Setelah periode berakhir tampilkan “Selesai”. Saat sisa negatif tampilkan selisih dan batas harian nol. Kirim sekali per ambang per anggaran per periode, termasuk ketika koreksi membuat nilai melintasi ambang yang sama lagi.
- **Kewajiban.** Catat pokok sebagai arus pembiayaan dan bunga sebagai belanja. Pembayaran Rp136.000 yang terdiri atas pokok Rp130.000 dan bunga Rp6.000 mengurangi kas Rp136.000 dan utang pokok Rp130.000. Sisa jadwal mencakup bunga yang masih harus dibayar. Pembayaran sebagian mengurangi tagihan terkait. Jangan kurangi kas ketika baru membuat jadwal.
- **Cadangan.** Setiap alokasi punya satu tujuan. Dari kas Rp1.000.000 dengan tabungan Rp200.000 dan cadangan tagihan Rp100.000 untuk tagihan Rp150.000, saldo bebas Rp650.000. Saat membayar penuh, lepaskan cadangan terkait bersama pembayaran. Kas menjadi Rp850.000 dan saldo bebas tetap Rp650.000.

Contoh ini menjadi dasar [pengujian](../testing/TEST_CASES.md) setelah pemilik menyetujui kebijakan terkait.

## Keputusan V1.1 dan V2.1

- Seluruh wallet lama likuid. Opening sekali ditambah perubahan efektif. Tidak ada penarikan otomatis. Tanggal kas maksimal hari ini WIB. Waktu audit UTC.
- Cadangan aktif adalah jumlah delta per wallet dan tujuan. Saldo bebas = kas − tabungan − cadangan tagihan semua tanggal − jumlah sisa utang belum dicadangkan sampai akhir bulan WIB atau horizon pilihan termasuk tunggakan. Piutang belum diterima dikecualikan.
- Alokasi dibatasi dana wallet dan target. Belanja dari tabungan melepas dan mendebit dalam satu commit. Arsip memerlukan alokasi nol. Koreksi belanja dilakukan di detail sebelum arsip.
- Kontrak lama tidak mengubah kas. Kontrak baru mencatat pokok sebagai pembiayaan. Arah dan pokok tetap. Batalkan dependensi dan kontrak sebelum membuat pengganti. Perubahan jadwal menjaga jumlah periode dan total tiap komponen serta mengunci tagihan yang masih memiliki pembayaran efektif.
- Cicilan dihitung dari tanggal pertama, pembulatan ke bawah per komponen, sisa di akhir. Tiap aksi melunasi maksimal satu tagihan. Urutan bawaan biaya, bunga, pokok. Pembagian manual wajib tepat dan tidak melebihi sisa. Biaya tambahan piutang tidak didukung.
- Pembayaran memakai cadangan wallet pembayar terlebih dahulu. Pembatalan menghapus efek periode asal, memulihkan cadangan dan mencatat alasan. Transfer bersih nol. Perubahan kas periode = pendapatan − belanja + pembiayaan masuk − pembiayaan keluar. CSV tidak menyertakan induk pembayaran bersama komponen.
