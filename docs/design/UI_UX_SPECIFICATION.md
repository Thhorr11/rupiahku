# Spesifikasi pengalaman pengguna

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Alur pertama

Setelah login, tampilkan “Buat wallet pertama”. Minta nama dan saldo awal dengan contoh Rp0. Tawarkan pilihan wallet utama secara eksplisit. Pengguna dapat mengganti nama dan kategori awal. Jangan mengisi data keuangan persona sebagai saldo nyata.

## Dashboard V1

Pada ponsel gunakan navigasi bawah Beranda, Transaksi, Wallet dan Lainnya. Tempatkan Kategori, Analitik dan Pengaturan di Lainnya. Pada desktop gunakan urutan yang sama di bilah samping. Tombol Catat tetap mudah dijangkau.

```text
Beranda                     [Catat]
Saldo saat ini           Rp590.000
Cash Rp490.000      Bank Rp100.000

[1–31 Des 2026 ▾]
Masuk Rp0            Keluar Rp10.000
Arus kas bersih          −Rp10.000
[Grafik harian]        [Lihat tabel]
Makanan                   Rp10.000

Transaksi terbaru       [Lihat semua]
13 Des  Nasi goreng   −Rp10.000  Cash
```

Contoh memakai saldo awal gabungan Rp600.000. Pemilih periode mengubah arus dan daftar. Label “Saldo saat ini” tetap menunjukkan keadaan terkini.

| Layar | Tindakan dan umpan balik |
|---|---|
| Transaksi | Cari deskripsi, filter tanggal, wallet, jenis dan kategori. Pertahankan filter saat kembali dari detail. Ekspor semua hasil |
| Form | Pilih Masuk, Keluar atau Transfer. Tampilkan tujuan dan biaya hanya untuk transfer. Tampilkan perubahan saldo sebelum menyimpan |
| Detail | Tampilkan status dan versi. Saat edit, tampilkan nilai lama dan baru. Saat batal, tampilkan dampak dan minta konfirmasi |
| Wallet | Tampilkan saldo per wallet dan penanda utama. Minta pengganti sebelum mengarsipkan wallet utama |
| Kategori | Kelola nama, jenis dan kata kunci. Pratinjau aturan terhadap contoh sebelum menyimpan |
| Analitik | Grafik harian dan kategori dengan angka, legenda dan tabel setara. Kecualikan transfer |
| Pengaturan | Wallet utama, awal periode, zona waktu WIB dan keluar |

## Percakapan Telegram

- `/start` dan `/help` menampilkan format singkat kepada pemilik. `/saldo` menampilkan saldo tiap wallet dan total.
- `Nasi goreng sarapan 10k` → “Tercatat · Nasi goreng · Rp10.000 keluar dari Cash · Makanan · Sarapan. Pengeluaran hari ini Rp10.000.” Tampilkan tombol Edit dan Batalkan terkait transaksi itu.
- `Makan 10 atau 15 ribu` → “Berapa yang dibayar? Kirim satu nominal, misalnya 15rb.” Tahan penyimpanan sampai jelas.
- `/undo` menampilkan transaksi aktif terakhir berdasarkan waktu pencatatan. Ikat konfirmasi ke ID dan versi yang ditampilkan. Pilihan “Ya, batalkan” dan “Kembali” menghindari pembatalan tanpa sengaja.
- `/budget` tersedia mulai V2. Tampilkan sisa, hari aktif dan batas harian. V3 melabeli jawaban dengan Fakta, Asumsi dan Estimasi.

## Keadaan dan aksesibilitas

Saat memuat, tampilkan penanda proses. Saat kosong, tampilkan “Belum ada transaksi” atau “Tidak ada hasil untuk filter ini”. Bila respons terputus, tampilkan “Status belum diketahui. Periksa riwayat.” Pertahankan isian dan kunci retry. Saat konflik versi, tawarkan muat ulang. Saat sesi berakhir, sembunyikan angka sampai login ulang.

Gunakan bahasa Indonesia, format Rp10.000, angka rata kanan, tanda plus atau minus dan label jenis. Sediakan fokus keyboard yang jelas, label pembaca layar, target sentuh minimal 44 piksel dan pesan kesalahan di dekat kolom. Uji lebar 360 dan 1280 piksel, pembesaran 200% dan nominal panjang. Tema gelap dan terang masih usulan OQ-002.
