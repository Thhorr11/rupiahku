# PRD lanjutan Rupiahku

**APFT · Draf 1.0 · 13 Desember 2026 · Satu pemilik · Bahasa Indonesia · IDR · Asia/Jakarta**

Dokumen ini melengkapi PRD APFT 1.0.0. V1.1 dan V2.1 adalah nama tahap perencanaan untuk pekerjaan ini. Seluruh aturan baru di bawah merupakan usulan implementasi. Nominal contoh hanya untuk pengujian.

## 1. Hasil yang ingin dicapai

Pemilik dapat menjawab empat pertanyaan dari Beranda tanpa menghitung ulang secara manual.

1. Berapa kas yang tersedia di semua wallet dan berapa yang masih bebas dipakai?
2. Berapa yang sudah disisihkan untuk setiap tujuan tabungan?
3. Berapa yang harus saya bayar, berapa yang akan saya terima, dan kapan jatuh temponya?
4. Ketika pembayaran dikoreksi atau dibatalkan, apakah saldo, sisa kewajiban dan laporan tetap cocok?

Target penerimaan adalah nol selisih rupiah pada semua contoh uji, nol pencatatan ganda akibat retry, seluruh riwayat lama tetap terbaca, serta semua alur utama dapat digunakan di layar 360 piksel dan desktop. Pertahankan operasi lokal tanpa layanan berbayar.

| Tahap | Wajib selesai | Bukti sebelum lanjut |
|---|---|---|
| V1.1 | Refactoring, perbaikan UI/UX, keamanan, bug dan tes regresi | Build, tes domain, API dan browser lulus dengan skema lama |
| V2.1 | Tabungan, utang, piutang, cicilan, pembayaran sebagian, pembatalan, saldo bebas dan migrasi | Rekonsiliasi, tes kegagalan atomik, migrasi dan pemulihan lulus |

Kedua tahap termasuk dalam permintaan. V2.1 tidak bergantung pada implementasi modul anggaran. Android/Kotlin, notifikasi bank, pemindahan ke cloud, AI, pengiriman pengingat eksternal, bunga berjalan otomatis, denda dinamis dan eksekusi pembayaran bank berada di luar lingkup. Pengingat jatuh tempo tampil di aplikasi.

## 2. Titik awal dan kompatibilitas

Implementasi yang diperiksa memakai React dan Vite di main.tsx, Hono dan polling Telegram di server.ts, aturan serta SQLite di ledger.ts, dan CSS di style.css. Penyimpanan memakai config, wallet, category, audit, revision, entry dan view current. Nilai awal ada di wallet.opening. Versi aktif menentukan entri yang dihitung. Pertahankan nilai awal sekali saja.

Pertahankan login pemilik, kategori dan kata kunci, wallet utama, pemasukan, pengeluaran, transfer, edit, void, pencarian, periode, grafik, CSV, backup dan Telegram yang sudah ada. Verifikasi ulang saat mulai karena workspace bisa berubah. Referensi awal adalah PRD bagian 12–16, BR-001–036, AC-001–014 dan AC-018–019. Dokumen ini memperinci pekerjaan terpilih dan tidak menyatakan semua gerbang PRD awal sudah terpenuhi.

## 3. V1.1 · Fondasi yang dapat diuji

### RF · Refactoring

| ID | Kebutuhan | Kriteria selesai |
|---|---|---|
| RF-01 | Pisahkan bootstrap server, konfigurasi, middleware, rute, layanan aplikasi, domain, repositori SQLite dan adaptor Telegram | Mengimpor modul domain dalam tes tidak membuka port, database pengguna atau koneksi eksternal |
| RF-02 | Pecah komponen Dashboard menjadi halaman, komponen form, dialog, tabel, grafik dan klien API | Komponen tampilan menerima data bertipe dan tindakan. Tidak ada salinan logika saldo di React |
| RF-03 | Gunakan tipe perintah dan skema validasi bersama, dengan batas eksplisit antara data jaringan dan data tepercaya | Hilangkan penggunaan any pada jalur simpan dan respons finansial. Tolak kolom tak dikenal, angka tak aman dan tanggal tidak sah |
| RF-04 | Buat modul hitung murni untuk IDR, tanggal WIB, sisa, proyeksi dampak dan validasi lintas entitas | Uji dengan waktu acuan tetap. Satu definisi dipakai halaman ringkasan, detail dan ekspor |
| RF-05 | Pisahkan akses data ringkasan dan daftar terperinci | Hindari memuat seluruh riwayat setiap kali halaman berganti. Gunakan paginasi dan filter sisi server untuk data besar. Ekspor tetap mencakup seluruh hasil filter |

Struktur opsional berikut dapat disesuaikan dengan repo. Pertahankan satu instalasi npm bila masih memadai.

```text
src/
  web/          pages, components, features, api, styles
  server/       bootstrap, routes, middleware, telegram
  domain/       ledger, savings, obligations, reporting
  db/           repositories, migrations
  shared/       contracts, validation
tests/          unit, integration, browser, fixtures
```

### UX · Alur dan tampilan

Pertahankan nama Rupiahku, bahasa Indonesia dan identitas hijau saat ini. Gunakan ukuran teks, jarak, warna status dan komponen yang konsisten. Beranda menampilkan ringkasan yang dapat dibuka ke rincian. Hindari menampilkan saldo bebas tanpa menjelaskan potongannya.

| ID | Layar | Interaksi wajib |
|---|---|---|
| UX-01 | Beranda | Tampilkan total kas sekarang, saldo bebas beserta tanggal batas, tabungan aktif, utang dan piutang terpisah, pemasukan/pengeluaran periode, transaksi terbaru serta tiga jatuh tempo terdekat. Tampilkan tunggakan lebih dulu |
| UX-02 | Navigasi | Desktop memakai sidebar. Ponsel memakai Beranda, Transaksi, Catat, Rencana dan Lainnya. Rencana memuat Tabungan, Utang, Piutang dan Cicilan. Wallet, Kategori, Analitik dan Keluar tetap mudah ditemukan |
| UX-03 | Transaksi | Form satu layar untuk pencatatan sederhana, format ribuan saat input, pilihan wallet, kategori dan tanggal. Transfer hanya menawarkan tujuan yang berbeda. Tampilkan biaya terpisah bila didukung. Pertahankan filter setelah kembali dari detail |
| UX-04 | Detail rencana | Tampilkan nominal awal, progres dengan teks, sisa, tanggal, status, tombol tindakan, riwayat dan tautan transaksi terkait. Sebelum simpan, tampilkan nilai sebelum/sesudah dan wallet terdampak |
| UX-05 | Aksesibilitas | Label eksplisit, navigasi keyboard, fokus dialog dan pengembalian fokus, Escape untuk menutup, status dengan teks dan ikon, target sentuh minimal 44 px. Grafik memiliki tabel atau ringkasan setara |
| UX-06 | Status aplikasi | Bedakan memuat, benar-benar kosong, filter kosong, gagal, data kedaluwarsa dan berhasil. Jangan tampilkan saldo nol ketika pengambilan data gagal. Pertahankan isian jika validasi gagal. Nonaktifkan kirim ganda saat proses berlangsung |
| UX-07 | Privasi tampilan | Tombol sembunyikan nominal berlaku pada kartu, daftar, grafik, tooltip dan pratinjau. Simpan hanya preferensi tampilan. Peringatkan bahwa CSV mengandung angka asli |

Contoh tampilan dan rekonsiliasi Beranda pada satu tanggal acuan dengan seluruh wallet likuid.

```text
Saldo saat ini                            Rp1.000.000
Saldo bebas hingga 31 Des 2026              Rp650.000   [Rincian]
  Tabungan                                  Rp200.000
  Cadangan tagihan                          Rp100.000
  Tagihan belum didanai                      Rp50.000

Harus dibayar                               Rp150.000
Akan diterima                               Rp300.000
Tagihan terdekat · 20 Des 2026              Rp150.000   [Bayar]
```

Mengubah periode laporan hanya mengubah arus dan transaksi periode tersebut. Saldo saat ini dan horizon perencanaan memiliki label dan kontrol tersendiri.

### BUG · Perbaikan dan regresi

Bedakan kejadian yang sudah terlihat dari risiko yang masih memerlukan reproduksi. Tambahkan tes sebelum memperbaiki setiap kasus.

| ID | Kondisi | Perilaku yang diminta |
|---|---|---|
| BUG-01 | Pernah terjadi EADDRINUSE saat npm run dev dijalankan dua kali di 127.0.0.1:4173 | Tangani kegagalan bind tanpa stack trace mentah. Sebutkan port dan cara memeriksa server atau memakai PORT lain. Jangan mematikan proses, memulai polling ganda atau mengubah alamat secara diam-diam |
| BUG-02 | UI saat ini mengenali saldo negatif lewat perbandingan teks pesan | Gunakan kode NEGATIVE_BALANCE dan rincian dampak. Konfirmasi terikat pemilik, payload, versi dan masa berlaku. Perubahan saldo membatalkan pratinjau lama. Flag confirm saja tidak cukup |
| BUG-03 | Respons hilang setelah commit, klik ganda, dua tab mengedit versi sama | Retry identik mengembalikan referensi hasil semula. Payload berbeda dengan kunci sama dan versi usang menghasilkan 409. UI menawarkan muat ulang tanpa menggandakan transaksi |
| BUG-04 | Saat refresh gagal atau respons lama datang belakangan | Pertahankan data terakhir dengan tanda waktu dan peringatan. Abaikan respons yang lebih lama. Saat 401, sembunyikan data dan arahkan ke login |
| BUG-05 | Uji batas tanggal, konflik kategori dan transfer ke wallet sama | Gunakan WIB termasuk pergantian hari. Pilihan kategori manual tidak tertimpa. Prioritas seri yang ambigu meminta pilihan. Transfer ke diri sendiri selalu ditolak backend |
| BUG-06 | Backup saat ini memeriksa integritas, FK dan jumlah revisi sebagai pembanding bisnis | Tambahkan verifikasi rekening per wallet, transaksi aktif, audit, revisi, alokasi, pembayaran, jadwal dan kunci replay dari snapshot yang konsisten. Pulihkan salinan ke folder uji kosong |

### SEC · Keamanan lokal

- **SEC-01** Pertahankan binding loopback, validasi Host dan Origin, cookie HttpOnly dan SameSite, CSP, no-store serta batas ukuran. Terapkan pemeriksaan sesi untuk seluruh rute data, ekspor dan mutasi. Setup awal hanya boleh berhasil sekali secara atomik. Jangan mengekspos data pemilik melalui status publik.
- **SEC-02** Pertahankan kompatibilitas hash scrypt lama. Rotasi sesi saat login, hapus sesi kedaluwarsa, batalkan sesi saat logout dan pertahankan batas 12 jam. Batasi percobaan login serta mutasi dengan respons 429 yang jelas. Uji penolakan permintaan lintas origin dan perlindungan CSRF untuk setiap jalur mutasi berbasis cookie.
- **SEC-03** Gunakan validasi skema ketat di server, SQL berparameter, batas panjang, cek agregat integer aman dan referensi aktif. Tolak tipe konten tidak sesuai. Gunakan kode kesalahan terstruktur untuk JSON rusak, validasi, konflik, rate limit dan kegagalan sementara.
- **SEC-04** Pisahkan audit bisnis terlindungi dari log teknis. Simpan referensi peristiwa, versi, pelaku, waktu dan alasan koreksi. Jangan log password, cookie, token, data pihak lain, nominal atau isi pesan di log teknis. Cegah formula CSV pada teks pengguna, termasuk spasi awal, kutip dan baris baru.
- **SEC-05** Jangan sajikan database, backup, .env, sumber atau berkas sementara melalui server statis. Pertahankan pengecualian Git. Backup manual tetap privat. Jelaskan batas perlindungan file SQLite lokal dalam README. Aktifkan Telegram hanya dengan konfigurasi eksplisit dan setelah server berhasil berjalan. Tes dilarang mengirim pesan nyata.

## 4. V2.1 · Aturan dan fitur keuangan

### FIN · Definisi bersama

- **FIN-01** Semua nominal uang dalam integer rupiah aman. Transaksi harus positif. Saldo, sisa, progres dan status dihitung dari peristiwa efektif. Tanggal bisnis memakai WIB, waktu audit memakai UTC. Tolak transaksi kas bertanggal masa depan. Izinkan target dan jadwal masa depan.
- **FIN-02** Kas wallet dihitung dari opening ditambah seluruh delta entri efektif pada wallet itu. Total kas mencakup semua wallet. Awalnya semua wallet lama dianggap likuid. Bila mendukung wallet nonlikuid, tampilkan terpisah dan larang pendanaan cadangan baru darinya.
- **FIN-03** Horizon default sampai akhir bulan WIB, termasuk hari akhir dan seluruh tunggakan. Dana dicadangkan mencakup tabungan aktif dan dana khusus tagihan, termasuk cadangan tagihan di luar horizon. Satu rupiah hanya boleh memiliki satu tujuan aktif.
- **FIN-04** Untuk setiap tagihan utang dalam horizon, ambil maksimum antara nol dan sisa tagihan dikurangi cadangan khusus tagihan itu. Jumlahkan hasil tersebut sebagai kewajiban belum didanai. Saldo bebas sama dengan kas likuid dikurangi seluruh cadangan aktif dan kewajiban belum didanai. Tampilkan nilai negatif sebagai kekurangan. Piutang yang belum masuk tidak menambah saldo bebas.
- **FIN-05** Cegah alokasi melebihi kas wallet yang belum dicadangkan maupun sisa target atau tagihan. Bila pengeluaran, transfer atau koreksi akan menghabiskan dana terikat, minta pelepasan atau pemindahan cadangan secara eksplisit. Konfirmasi saldo negatif biasa tidak melewati batas cadangan. Pemakaian dana tagihan untuk membayar tagihan terkait diperbolehkan dalam satu commit.
- **FIN-06** Pisahkan pendapatan dan belanja biasa dari arus pokok pinjaman. Tampilkan arus pembiayaan terpisah agar perubahan kas dapat direkonsiliasi. Transfer internal bernilai nol secara gabungan. Jangan menghitung jadwal, cadangan atau target sebagai pengeluaran. Tampilkan pada CSV jenis, ID sumber dan komponen agar nominal induk tidak dijumlah ulang bersama komponennya.

### SAV · Tabungan

| ID | Cerita pengguna | Kriteria penerimaan |
|---|---|---|
| SAV-01 | Saya ingin membuat beberapa target | Nama wajib, jumlah target positif, tenggat dan catatan opsional. Dapat mengedit target dengan versi terbaru. Tolak target baru di bawah dana yang sudah dicadangkan |
| SAV-02 | Saya ingin menyisihkan uang dari wallet pilihan | Tampilkan dana tersedia sebelum alokasi. Catat alokasi per wallet. Kas tetap, saldo bebas turun, dan progres sama dengan alokasi aktif dibagi target × 100% |
| SAV-03 | Saya ingin melepas sebagian dana atau menggunakannya | Pelepasan menaikkan saldo bebas tanpa menambah kas. Aksi Gunakan dana melepaskan alokasi dan membuat satu pengeluaran terkait secara atomik. Tolak nominal melebihi alokasi wallet tersebut |
| SAV-04 | Saya ingin melihat progres dan riwayat | Status Aktif, Tercapai atau Diarsipkan. Melepas dana dari target tercapai mengembalikan status Aktif. Arsip hanya ketika alokasi nol. Riwayat selalu dapat dibaca |

### OBL · Utang dan piutang

- **OBL-01** Pilih arah secara eksplisit. “Saya berutang” adalah kewajiban membayar. “Saya memberi pinjaman” adalah piutang. Isi nama atau alias pihak, sisa pokok awal, tanggal pencatatan, jatuh tempo, metode pencatatan dan catatan opsional. Untuk satu pembayaran, buat tepat satu tagihan. Untuk cicilan, gunakan jadwal sebagai sumber tagihan yang sama.
- **OBL-02** Pilih “Saldo sudah mencakup transaksi ini” untuk kewajiban lama sehingga tidak ada perubahan wallet. Pilih “Catat perpindahan uang sekarang” untuk transaksi baru, dengan wallet wajib dan pratinjau dampak. Jangan membuat ulang transaksi lama yang dipakai sebagai saldo awal.
- **OBL-03** Sediakan filter arah, pihak, status, tanggal jatuh tempo dan tunggakan. Tampilkan pokok tersisa, jumlah tagihan tersisa termasuk bunga dan biaya, pembayaran terakhir, serta total yang jatuh tempo dalam horizon. Piutang dan utang tidak saling menghapus.
- **OBL-04** Simpan pembayaran penuh atau sebagian dengan wallet, tanggal, rincian komponen dan bukti audit. Tolak pembayaran nol, melebihi sisa, sebelum tanggal pencatatan, atau pada kewajiban lunas. Status dasar Belum dibayar, Sebagian atau Lunas. Label Terlambat muncul jika tanggal jatuh tempo telah lewat dan masih ada sisa.
- **OBL-05** Kunci arah dan pokok awal setelah ada pembayaran. Ubah data keuangan dengan pembalikan dan penggantian yang dapat ditelusuri. Batalkan hanya setelah memeriksa dependensi. Jangan menghapus permanen riwayat. Koreksi entri terkait melalui detail sumber agar transaksi biasa tidak dapat merusak saldo kewajiban.

| Peristiwa | Perubahan kas | Dampak pada laporan biasa |
|---|---:|---|
| Mencatat kewajiban lama | 0 | Tidak ada |
| Menerima pokok pinjaman baru | +pokok | Arus pembiayaan masuk |
| Meminjamkan uang baru | −pokok | Arus pembiayaan keluar |
| Membayar utang | −(pokok + bunga + biaya) | Pokok keluar di pembiayaan, bunga dan biaya sebagai belanja |
| Menerima piutang | +(pokok + bunga diterima) | Pokok masuk di pembiayaan, bunga diterima sebagai pemasukan |
| Membatalkan pembayaran | Kebalikan dampak semula | Hilangkan dampak efektif pembayaran pada periode asal, pertahankan riwayat audit |

### INS · Cicilan dan pembayaran

1. **INS-01** Pilih jumlah periode, tanggal pertama, pokok, total bunga dan biaya tetap yang diketahui. Tampilkan jadwal sebelum konfirmasi. Dukung input jadwal khusus jika jumlah tiap komponen tepat sama dengan total kontrak. Untuk piutang, biaya tambahan tidak didukung pada tahap ini.
2. **INS-02** Bagi setiap komponen dalam rupiah bulat ke bawah dan tempatkan selisih pada periode terakhir. Tolak jadwal bernilai nol per tagihan. Jika tanggal 29–31 tidak ada, gunakan akhir bulan. Hitung bulan berikutnya dari tanggal awal sehingga 31 Januari 2027 menghasilkan 28 Februari dan 31 Maret.
3. **INS-03** Pilih tagihan yang dibayar. Usulkan tagihan terbuka tertua. Untuk pembayaran sebagian, usulkan urutan biaya, bunga, lalu pokok. Tampilkan komponen sebelum konfirmasi dan izinkan pembagian manual yang valid sesuai bukti. Jumlah komponen harus sama dengan nominal dan tidak boleh melampaui sisa tiap komponen. Satu pembayaran hanya untuk satu tagihan pada tahap ini.
4. **INS-04** Dana tagihan dapat dicadangkan atau dilepas per wallet. Gunakan cadangan wallet pembayar sampai sebesar nilai pembayaran. Jika cadangan di wallet lain akan melebihi sisa tagihan, minta pengguna melepaskan kelebihannya sebelum melanjutkan. Pembayaran, konsumsi cadangan, entri kas, perubahan versi dan audit harus berhasil atau gagal bersama.
5. **INS-05** Batalkan pembayaran dengan alasan dan konfirmasi yang memperlihatkan seluruh dampak. Pulihkan komponen tagihan, kas, cadangan terpakai dan status tepat sekali. Jika perubahan berikutnya membuat pemulihan tidak valid, tolak dengan konflik dan jelaskan dependensi yang perlu diselesaikan. Perubahan jadwal setelah pembayaran hanya boleh menyentuh bagian belum dibayar dan harus menjaga total sisa.
6. **INS-06** Dashboard Cicilan memperlihatkan jumlah angsuran terbuka, nilai sisa, tanggal terdekat dan riwayat. Menampilkan cicilan pada dua layar tidak boleh menggandakan kewajiban di Beranda. Membuka aplikasi pada hari jatuh tempo tidak menghasilkan debit otomatis.

## 5. Kontrak implementasi

### Data dan API

Pertahankan satu jalur tulis. Gunakan migrasi bernomor dengan pemeriksaan versi. Nama berikut merupakan rancangan logis dan boleh disesuaikan selama relasi dan perilakunya terjaga.

| Entitas | Isi minimum dan integritas |
|---|---|
| savings_goal | ID, nama, target_idr, tenggat opsional, status arsip, versi |
| obligation | ID, arah, alias, mode awal, pokok awal, tanggal, referensi pencairan opsional, versi |
| due | ID, obligation_id, nomor urut unik per kewajiban, tanggal dan komponen pokok, bunga, biaya |
| reserve_event | ID, wallet_id, tepat satu tujuan goal_id atau due_id, delta, permintaan audit unik per urutan, sumber pembalikan opsional |
| payment | ID, due_id, wallet_id, tanggal, komponen, referensi unik ke transaksi dan revisi kas terkait, versi, status dan alasan pembatalan |
| audit dan revision | Pertahankan ID lama. Kaitkan semua efek satu perintah dengan satu identitas permintaan. Larang dua pembalikan efektif untuk sumber yang sama |

Indeks untuk tujuan cadangan, tanggal jatuh tempo, pembayaran per tagihan dan versi transaksi. Terapkan FK, batas nilai dan keunikan di database. Hitung ulang total dari sumber efektif atau buktikan setiap agregat tersimpan dapat direkonsiliasi. Pastikan transaksi pembiayaan tidak otomatis diperlakukan sebagai pengeluaran oleh daftar lama.

Pertahankan kompatibilitas GET /api/state dan POST /api/save serta sesi yang ada. Usulan perluasan POST /api/save memakai action bertipe untuk goal.create, goal.update, goal.archive, reserve.allocate, reserve.release, goal.spend, obligation.create, obligation.update, payment.record dan payment.void. Tambahkan GET /api/planning?through=YYYY-MM-DD dan detail per ID yang terlindungi. Nama rute boleh menyesuaikan selama klien, dokumentasi dan tes konsisten.

Contoh perintah pembayaran Rp136.000, dengan pokok Rp130.000 dan bunga Rp6.000.

```json
{
  "key": "9df3b403-02ea-4677-9fdf-38184056e65e",
  "command": {
    "action": "payment.record",
    "dueId": 42,
    "expectedVersion": 3,
    "walletId": 1,
    "date": "2026-12-13",
    "amountIdr": 136000,
    "principalIdr": 130000,
    "interestIdr": 6000,
    "feeIdr": 0
  }
}
```

Periksa replay sebelum menolak versi lama. Versi pada contoh merujuk kewajiban induk dan naik setiap pembayaran. Di dalam transaksi tulis, periksa ulang versi, sisa, cadangan dan saldo. Commit sebelum mengirim sukses. Balas dengan ID, versi dan dampak terverifikasi. Kode minimum mencakup VERSION_CONFLICT, KEY_REUSED, INSUFFICIENT_UNRESERVED_FUNDS, OVERPAYMENT dan NEGATIVE_BALANCE. Jangan gunakan teks terjemahan sebagai pengendali logika.

### Migrasi dan pemulihan

1. Buat fixture skema lama dengan wallet, transfer, edit, void, kategori, sesi uji, kredensial sintetis dan kunci replay. Simpan hasil yang diharapkan sebelum migrasi.
2. Uji skema baru dari basis kosong dan dari fixture lama. Ambil snapshot konsisten sebelum perubahan. Jika snapshot gagal, jangan lanjutkan. Jalankan migrasi secara atomik dan catat versinya. Eksekusi ulang tidak boleh menggandakan data.
3. Bandingkan saldo per wallet, total per kategori, transaksi efektif, versi, audit, login dan hasil replay. Modul baru mulai kosong. Jangan menyimpulkan utang atau tabungan otomatis dari deskripsi lama.
4. Simulasikan kegagalan di tengah migrasi. Pulihkan ke direktori baru, periksa integrity_check dan foreign_key_check, lalu jalankan tes baca dan tulis sintetis. Jangan menimpa salinan lama. Dokumentasikan cara menangani transaksi yang masuk setelah snapshot sebelum rollback.
5. Sediakan panduan penerapan terpisah untuk data asli. Hentikan penulisan sebelum penerapan, verifikasi target dan backup, migrasikan hanya atas tindakan sadar pemilik, lalu bandingkan hasil sebelum membuka kembali akses.

## 6. Matriks penerimaan

Gunakan fixture terpisah kecuali kasus menyebut skenario sebelumnya. Jalankan pada database sintetis. Semua tes di bawah adalah spesifikasi dan belum dieksekusi atas fitur baru.

| ID | Cakupan | Langkah | Hasil wajib |
|---|---|---|---|
| T01 | RF-01–05 | Impor domain tanpa server, build, jalankan tes lama, ambil dua halaman riwayat dan ekspor | Tidak ada efek jaringan. Build dan tes lulus. CSV mencakup semua hasil filter tanpa duplikasi |
| T02 | BUG-01 | Buka server kedua pada port yang dipakai di lingkungan uji | Pesan tindakan jelas. Proses pertama tetap sehat. Tidak ada polling kedua |
| T03 | BUG-02–03 | Ajukan saldo negatif, ubah saldo dari tab lain dan kirim konfirmasi lama. Ulangi pengiriman sukses dengan key identik lalu ubah payload | Konfirmasi lama ditolak. Replay menghasilkan satu efek. Payload berbeda dengan key lama memberi 409 |
| T04 | BUG-04–05 | Tunda respons lama, gagalkan refresh, coba tanggal 16.59 dan 17.00 UTC, kata kunci seri dan transfer ke wallet sama | Data baru tetap tampil dengan status benar. Tanggal WIB berganti, kategori dikonfirmasi dan transfer ditolak |
| T05 | UX-01–07 | Uji 360, 768 dan 1280 px, nominal panjang, pembesaran 200%, keyboard, privasi, filter dan keadaan kosong | Tidak ada kontrol utama terpotong. Fokus kembali setelah dialog. Angka tersembunyi sesuai pilihan. Filter tidak hilang |
| T06 | SEC-01–03 | Uji dua setup bersamaan, akses tanpa sesi, origin asing, JSON rusak, percobaan login berlebih, logout dan kedaluwarsa | Satu pemilik, akses gagal tanpa kebocoran. Status 400/401/403/409/429 sesuai kasus. Data tidak berubah |
| T07 | SEC-04–05 | Masukkan teks mirip formula di CSV, cek log sintetis dan akses berkas privat dari HTTP | Teks diekspor aman, data privat tidak tercetak atau tersaji, tidak ada pesan Telegram nyata |
| T08 | SAV-01–04 | Kas Rp1.000.000, target Rp600.000. Sisihkan Rp300.000 lalu lepas Rp100.000 | Progres awal 50%, kas tetap, saldo bebas Rp700.000 lalu Rp800.000. Arsip ditolak selama dana terikat |
| T09 | SAV-03, FIN-05 | Lanjut T08, gunakan Rp50.000 dari tabungan untuk belanja | Kas Rp950.000, tabungan Rp150.000, bebas Rp800.000. Belanja tepat Rp50.000 |
| T10 | FIN-01–05 | Kas Rp1.000.000, tabungan Rp200.000, tagihan Rp150.000 dengan cadangan Rp100.000, piutang Rp300.000 | Belum didanai Rp50.000 dan bebas Rp650.000. Setelah bayar penuh kas Rp850.000, cadangan tagihan nol, bebas tetap Rp650.000 |
| T11 | OBL-01–02 | Pada dua fixture kas Rp500.000, catat utang lama dan pinjaman baru masing-masing Rp300.000 | Kas pada fixture pertama Rp500.000 dan kedua Rp800.000. Pendapatan biasa nol pada keduanya |
| T12 | OBL-03–04 | Pinjamkan Rp200.000 dari kas Rp500.000 lalu terima Rp80.000 pokok dan Rp5.000 bunga yang dijadwalkan | Kas Rp385.000, piutang pokok Rp120.000, pemasukan biasa Rp5.000. Pembayaran berlebih ditolak |
| T13 | INS-01–02 | Jadwalkan pokok Rp100.000 untuk tiga bulan mulai 31 Januari 2027 tanpa biaya | Rp33.333, Rp33.333 dan Rp33.334. Jatuh tempo 31 Jan, 28 Feb dan 31 Mar |
| T14 | INS-03–06, FIN-06 | Empat tagihan masing-masing pokok Rp130.000 dan bunga Rp6.000. Bayar satu penuh | Tiga tagihan tersisa senilai Rp408.000, pokok Rp390.000, kas turun Rp136.000, belanja hanya Rp6.000 |
| T15 | INS-03, OBL-04 | Bayar Rp36.000 dari satu tagihan Rp136.000 dengan bunga Rp6.000 dan tanpa biaya. Tinjau setelah jatuh tempo | Bunga lunas, pokok berkurang Rp30.000. Sisa Rp100.000, status Sebagian dan Terlambat. Tidak ada debit otomatis |
| T16 | INS-04–05, OBL-05 | Batalkan pembayaran T10, ulangi permintaan, lalu coba edit entri pembayaran dari transaksi biasa | Kas dan cadangan kembali ke keadaan awal satu kali. Edit langsung ditolak. Jejak pembatalan tersedia |
| T17 | FIN-05, INS-04 | Dua tab mencoba melunasi tagihan sama. Pada fixture lain paksa gagal setelah entri kas sebelum audit selesai | Hanya satu pelunasan sah. Pada kegagalan seluruh perubahan di-rollback, saldo dan cadangan tetap |
| T18 | BUG-06, RF-05 | Migrasikan skema lama dua kali, uji rollback dan pulihkan backup terpisah | Tidak ada selisih saldo, versi, relasi, audit atau kunci replay. Data lama tetap dapat dibuka |
| T19 | FIN-03–04 | Kas Rp500.000, tunggakan Rp70.000, tagihan bulan depan Rp100.000 dengan cadangan Rp40.000. Horizon akhir bulan ini lalu bulan depan | Saldo bebas Rp390.000 kemudian Rp330.000. Cadangan tidak dikurangi dua kali |
| T20 | RF-04, FIN-06 | Transfer Rp50.000 dari A Rp500.000 ke B Rp100.000. Edit pengeluaran A Rp10.000 menjadi Rp12.000 lalu batalkan | A akhir Rp450.000, B Rp150.000, total Rp600.000. Transfer tidak menjadi belanja atau pendapatan |

## 7. Kriteria selesai dan pelaporan

- Seluruh kebutuhan wajib memiliki bukti implementasi dan hasil pengujian yang dapat diulang. Lengkapi tes regresi asli dengan uji domain, integrasi SQLite, kontrak API dan alur browser untuk setiap fitur baru.
- Target pengukuran awal mengikuti PRD lama. Dengan 50.000 transaksi sintetis, ukur P95 API non-AI ≤1 detik dan pemuatan awal dashboard ≤3 detik. Laporkan mesin, kondisi pengujian, jumlah sampel dan hasil aktual. Jika pengukuran belum dilakukan, nyatakan belum terverifikasi.
- Tidak boleh ada bug kritis atau tinggi terbuka terkait otorisasi, kehilangan data, salah saldo, duplikasi atau pemulihan. Semua hitungan rupiah pada matriks harus tepat. Jangan menyembunyikan tes gagal atau dilewati.
- Perbarui panduan Windows, kontrak API, diagram data dan catatan perubahan. Laporkan perubahan perilaku, status T01–T20, bukti backup dan restore, risiko tersisa serta langkah menjalankan versi baru. Pisahkan kesiapan kode lokal dari keputusan menerapkan migrasi ke data pribadi.

**Keputusan produk yang perlu terlihat saat review** meliputi horizon akhir bulan, perlakuan pokok sebagai pembiayaan, urutan pembagian pembayaran parsial, satu pembayaran per tagihan per aksi, dan pemisahan kewajiban lama dari perpindahan kas baru. Tampilkan asumsi ini dalam demo serta dokumentasi agar pemilik dapat menilainya sebelum migrasi.
