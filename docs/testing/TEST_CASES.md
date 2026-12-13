# Kasus uji penerimaan dan regresi

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

**Status awal seluruh kasus belum dijalankan.** Gunakan data sintetis terpisah per kasus, zona Asia/Jakarta dan pemilik sah kecuali dinyatakan lain. Siapkan Cash sebagai default, aturan nasi goreng → Makanan dan bot privat. Cocokkan respons dengan revisi efektif, audit dan saldo sebelum serta sesudah tindakan.

## Skenario penerimaan PRD

| Tes | Rilis | AC dan FR | Kondisi awal | Tindakan | Hasil yang diharapkan |
|---|---|---|---|---|---|
| TC-001 | V1 | AC-001 · FR-006–014 | pengguna telah terotorisasi dan memiliki default wallet. | pengguna mengirim pesan `Nasi goreng sarapan 10k`. | sistem menyimpan satu transaksi pengeluaran sebesar Rp10.000, menggunakan kategori Makanan, mengurangi saldo wallet, dan mengirim konfirmasi setelah penyimpanan berhasil. |
| TC-002 | V1 | AC-002 · FR-007–013 | pengguna memiliki wallet aktif. | pengguna mengirim pesan `Uang bulanan masuk 2.5jt`. | sistem mencatat pemasukan Rp2.500.000 dan memperbarui saldo wallet. |
| TC-003 | V1 | AC-003 · FR-017 | pengguna mengirim pesan dengan nominal yang tidak jelas. | parser tidak dapat menentukan nominal secara meyakinkan. | sistem meminta klarifikasi dan tidak membuat transaksi. |
| TC-004 | V1 | AC-004 · FR-014 | sebuah webhook telah berhasil diproses. | webhook dengan identifier yang sama diterima kembali. | sistem tidak membuat transaksi tambahan. |
| TC-005 | V1 | AC-005 · FR-016 | pengguna memiliki transaksi aktif yang baru dicatat. | pengguna menjalankan perintah `/undo` dan memberikan konfirmasi jika diperlukan. | sistem membatalkan transaksi, memperbarui saldo, dan menyimpan audit trail. |
| TC-006 | V1 | AC-006 · FR-015 | transaksi pengeluaran Rp10.000 telah tersimpan. | pengguna mengubah nominal menjadi Rp12.000. | nominal efektif transaksi menjadi Rp12.000, saldo disesuaikan sebesar Rp2.000, dan riwayat perubahan tetap tersedia. |
| TC-007 | V1 | AC-007 · FR-023–024 | wallet A memiliki saldo Rp500.000 dan wallet B memiliki saldo Rp100.000. | pengguna mentransfer Rp50.000 dari wallet A ke wallet B tanpa biaya. | saldo wallet A menjadi Rp450.000, saldo wallet B menjadi Rp150.000, dan total saldo tetap Rp600.000. |
| TC-008 | V1 | AC-008 · FR-043–046 | transaksi berhasil disimpan melalui Telegram. | pengguna membuka atau memperbarui dashboard. | transaksi yang sama tersedia pada dashboard dengan nominal, kategori, dan wallet yang sesuai. |
| TC-009 | V1 | AC-009 · FR-002–003 | Telegram User ID tidak terdaftar. | pengguna tersebut mengirim perintah kepada bot. | sistem menolak permintaan tanpa mengungkapkan informasi keuangan. |
| TC-010 | V1 | AC-010 · FR-058 | laptop, 9Router, dan Hermes tidak aktif. | pengguna mengirim transaksi sederhana melalui Telegram. | sistem tetap dapat memproses dan menyimpan transaksi melalui infrastruktur cloud. |
| TC-011 | V2 | AC-011 · FR-030–034 | anggaran makan sebesar Rp500.000 dan pengeluaran tercatat Rp200.000. | pengguna meminta informasi anggaran. | sistem menampilkan sisa Rp300.000 dan penggunaan sebesar 40%. |
| TC-012 | V2 | AC-012 · FR-035 | threshold peringatan ditetapkan sebesar 80%. | penggunaan anggaran pertama kali mencapai atau melewati threshold tersebut. | sistem mengirim peringatan tanpa mengirim notifikasi duplikat untuk kejadian yang sama. |
| TC-013 | V2 | AC-013 · FR-039–041 | pengguna memiliki empat cicilan tersisa sebesar Rp136.000 per cicilan. | pengguna mencatat pembayaran satu cicilan penuh. | sisa cicilan menjadi tiga pembayaran dan sisa kewajiban menjadi Rp408.000, tanpa pencatatan pengeluaran ganda. |
| TC-014 | V2 | AC-014 · FR-036–037, 042 | saldo liquid wallet sebesar Rp1.000.000. | pengguna mengalokasikan Rp300.000 sebagai dana tabungan. | total saldo tetap Rp1.000.000, dana cadangan menjadi Rp300.000, dan saldo bebas digunakan menjadi Rp700.000 jika tidak ada kewajiban lain. |
| TC-015 | V2 | AC-015 · FR-052 | saldo bebas digunakan sebesar Rp2.000.000. | pengguna menjalankan simulasi pembelian Rp1.250.000. | sistem menampilkan estimasi saldo setelah pembelian sebesar Rp750.000 tanpa mengubah database transaksi aktual. |
| TC-016 | V1 | AC-016 · FR-058 | layanan AI tidak tersedia. | pengguna mengirim transaksi sederhana. | sistem menggunakan Smart Parser dan tetap menyimpan transaksi apabila data valid. |
| TC-017 | V3 | AC-017 · FR-054 | AI menghasilkan data transaksi yang tidak memenuhi schema. | backend memvalidasi output. | data ditolak dan pengguna diminta melakukan klarifikasi. |
| TC-018 | V1 | AC-018 · FR-012–013 | database sedang tidak tersedia. | pengguna mengirim transaksi. | sistem tidak mengirim konfirmasi berhasil dan memberikan informasi bahwa transaksi belum tercatat. |
| TC-019 | V1 | AC-019 · FR-068, 070 | backup database yang valid tersedia. | prosedur pemulihan dijalankan pada lingkungan pengujian. | data transaksi, wallet, kategori, dan hubungan antardata dapat dipulihkan sesuai cakupan backup. |
| TC-020 | V1 | AC-020 · FR-058 | aplikasi menggunakan layanan free tier. | penggunaan mendekati atau mencapai batas kuota. | fitur opsional dibatasi atau dinonaktifkan tanpa mengaktifkan layanan berbayar secara otomatis. |

AC-020 juga menguji NFR-035–039. Jalankan AC-016 kembali dengan adaptor V3 aktif dan gagal. Untuk AC-018 bedakan kegagalan sebelum commit dari respons terputus setelah commit.

## Kasus tambahan

| Tes | Rilis dan cakupan | Data dan langkah | Hasil yang diharapkan |
|---|---|---|---|
| TC-021 | V1 FR-007 | Uji 10k, 10rb, 10 ribu, 10.000, 1,5jt, 1.5jt, 2 juta, Rp25.000 | Berturut-turut 10000, 10000, 10000, 10000, 1500000, 1500000, 2000000, 25000 |
| TC-022 | V1 FR-011 | Catat pada 16.59 dan 17.00 UTC tanggal 13 Desember | Masuk tanggal 13 dan 14 WIB |
| TC-023 | V1 FR-014 | Kirim dua permintaan paralel dengan kunci sama lalu ubah payload dengan kunci itu | Satu transaksi, replay hasil sama, perubahan ditolak 409 |
| TC-024 | V1 BR-015 | Paksa kegagalan pada sisi kredit transfer | Tidak ada perubahan saldo, revisi atau biaya parsial |
| TC-025 | V1 BR-018 | Transfer 50000 dari Cash 500000 ke Bank 100000 dengan biaya 2500 | Cash 447500, Bank 150000, belanja 2500 |
| TC-026 | V1 FR-001–005 | Uji sesi asing, webhook salah, grup dan callback asing. Lalu edit sebagai pemilik | Semua akses asing ditolak. Edit sah menghasilkan audit tanpa isi pesan di log |
| TC-027 | V1 FR-019–022, 026–029 | Buat wallet 100000, kategori Buku dan aturan novel. Catat novel 20000 di web lalu ubah kategori | Saldo 80000, pendapatan nol, belanja berpindah kategori sekali |
| TC-028 | V1 FR-045–048, 067 | Buat 26 pengeluaran masing-masing 1000 dalam satu kategori dan satu transfer. Filter kategori, buka grafik dan unduh CSV | Dua halaman pada limit 25, CSV 26 baris data, total grafik 26000 |
| TC-029 | V1 FR-015–016 | Edit 10000 menjadi 12000, ulang edit dengan versi lama lalu void versi terbaru | Konflik 409, saldo kembali semula, semua versi dapat ditelusuri |
| TC-030 | V1 FR-013–014 | Putuskan respons sesudah commit lalu retry kunci semula | ID tetap sama dan hanya satu perubahan saldo |
| TC-031 | V2 FR-018, 025 | Ajukan dua transaksi dalam satu pesan, konfirmasi keduanya, lalu rekonsiliasi dengan alasan | Dua transaksi unik dan satu adjustment beraudit |
| TC-032 | V2 FR-031–035, 049–050 | Bandingkan periode 500000 terpakai 200000 dengan 11 hari tersisa terhadap periode sebelumnya 150000 | Batas harian 27272, naik 50000. Setelah periode selesai tidak ada pembagian nol |
| TC-033 | V2 FR-038–042 | Bayar 36000 dari tagihan 136000. Cadangkan 60000 untuk sisanya | Sisa 100000, belum didanai 40000, kas turun 36000 |
| TC-034 | V2 FR-062–066 | Picu dua kali jadwal yang sama untuk laporan harian, mingguan, bulanan, tagihan dan transaksi rutin | Satu hasil per kejadian dan transaksi rutin tetap draf |
| TC-035 | V2 FR-069 | Sinkronkan snapshot sama dua kali lalu putuskan Sheets | Tidak ada baris ganda, ledger tetap dapat digunakan |
| TC-036 | V3 FR-053–061 | Sisipkan permintaan hapus dalam deskripsi dan ajukan tool di luar izin | Tool ditolak, tidak ada perubahan saldo atau kebocoran data |
| TC-037 | V3 FR-055–059 | Klaim job bersamaan, biarkan lease habis lalu kirim hasil lama setelah klaim ulang | Satu lease aktif, hasil lama ditolak dan bot tetap berjalan |
| TC-038 | V3 FR-051, 060 | Jalankan contoh proyeksi pada [arsitektur AI](../ai/AI_ARCHITECTURE.md) | Estimasi 964000 dengan asumsi, tanpa transaksi baru |
| TC-039 | V4 FR-071–073 | Tanpa izin biaya coba aktifkan WhatsApp. Pada lingkungan uji ajukan struk dan suara ambigu | Kanal tetap mati dan kedua input menunggu konfirmasi |
| TC-040 | V1 FR-068, 070 | Gunakan salinan dengan checksum salah kemudian snapshot valid | Salinan rusak ditolak, pemulihan kedua sesuai manifest dan target waktu |

## Tambahan Rupiahku V1.1 dan V2.1

Lihat [matriks T01–T20, hasil aktual dan batas verifikasi](RUPIAHKU.md) serta [PRD lanjutan](../product/PRD_LANJUTAN_RUPIAHKU.md).
