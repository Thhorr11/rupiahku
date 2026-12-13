# Arsitektur AI opsional

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Urutan pemrosesan

V1 menyelesaikan pesan sederhana memakai aturan. V2 menghitung simulasi tanpa model. V3 menambahkan bantuan bahasa setelah persetujuan penggunaan data.

1. Jalankan autentikasi, deduplikasi dan parser lokal di backend. Bila sudah jelas, langsung gunakan jalur biasa.
2. Bila ambigu, utamakan klarifikasi. Gunakan model hanya jika diaktifkan, tujuan dan penyedia disetujui, serta kuota tersedia. Jangan memindahkan input lokal ke penyedia cloud tanpa izin terpisah.
3. Kirim potongan teks minimum yang sudah disamarkan. Workers AI diusulkan untuk ekstraksi singkat. Gunakan 9Router melalui pekerjaan keluar untuk model pilihan dan Hermes untuk analisis terbatas.
4. Validasi kandidat menurut [kontrak agen](AGENT_SPECIFICATION.md). Tampilkan usulan kepada pemilik. Konfirmasi yang sah masuk kembali melalui mesin transaksi.
5. Bila model gagal, tampilkan format sederhana atau laporan deterministik. Batasi waktu sinkron hingga 30 detik dan pindahkan analisis panjang ke antrean.

## Data minimum

| Tugas | Data yang boleh dikirim setelah izin | Hasil |
|---|---|---|
| Ekstraksi | Frasa transaksi tersaring dan alias kategori | Kandidat terstruktur |
| Pola belanja | Total kategori per periode dan ID bukti sementara | Pilihan metrik dan periode pembanding |
| Simulasi | Harga dan hasil perhitungan backend | Penjelasan skenario |
| Proyeksi | Agregat masuk, keluar dan kewajiban jatuh tempo | Ringkasan asumsi dan estimasi |

Jangan kirim token, ID Telegram, nama pihak utang, ekspor mentah atau seluruh riwayat. Jika penyamaran menghilangkan informasi yang diperlukan, minta input manual. Catat status, durasi, penggunaan kuota dan versi model tanpa prompt mentah.

## Perhitungan yang dapat diulang

Simulasi memakai saldo bebas dikurangi harga. Proyeksi kas akhir bulan memakai kas kini ditambah penerimaan yang diperkirakan, dikurangi pembayaran terjadwal yang belum terjadi serta estimasi pengeluaran variabel. Keluarkan pembayaran terjadwal dari basis belanja variabel. Jangan mengurangi cadangan dari kas aktual untuk kedua kalinya.

Contoh kas Rp1.000.000, penerimaan Rp200.000, tagihan Rp136.000 dan belanja variabel Rp20.000 selama lima hari menghasilkan estimasi Rp964.000. Tampilkan tanggal acuan, horizon, sumber nilai dan asumsi harian. Jika data kurang, minta asumsi atau tampilkan “Data belum cukup”. Backend mengisi angka dari hasil terverifikasi.

## Syarat aktivasi

Uji biaya, lokasi pemrosesan, retensi, kompatibilitas, latensi dan pemadaman setiap adaptor. Tetapkan batas permintaan dan penghentian saat kuota tidak diketahui atau habis. Uji ulang AC-010 dan AC-016 setelah setiap perubahan penyedia. OQ-014–018, 024 dan 028 tetap terbuka.
