# Rencana pengujian dan gerbang rilis

APFT · Draf untuk ditinjau · [PRD 1.0.0](../product/PRD.md) · 13 Desember 2026

## Strategi

Developer menjalankan tes otomatis pada setiap perubahan. QA meninjau bukti sebelum promosi. Product Owner melakukan uji penerimaan dan memutuskan rilis. Satu orang dapat menjalankan ketiga peran. Semua hasil masih menunggu implementasi.

| Lapisan | Cakupan | Metode |
|---|---|---|
| Unit | Parser, tanggal, kategori, ledger, anggaran, cadangan | Vitest dengan waktu tetap dan tabel contoh |
| Integrasi | Database uji, indeks unik, rollback, migrasi, webhook | Replay paralel, kegagalan terkontrol dan pemeriksaan baris |
| Kontrak | [API](../api/API_SPECIFICATION.md), bot dan model | Fixture sah, salah tipe, konflik dan timeout |
| Alur pengguna | Web ponsel dan desktop, bot privat | Playwright dan bot staging |
| Operasional | Kuota, ekspor, restore dan rollback | Lingkungan terisolasi, catat waktu mulai dan selesai |

## Pengukuran kebutuhan nonfungsional

| ID | Prosedur dan kriteria |
|---|---|
| NFR-001–005 | Isi 50.000 transaksi sintetis. Ukur 200 permintaan per jalur dalam kondisi jaringan yang dicatat. Urutkan waktu dan pilih peringkat 190 untuk P95. Bot sederhana ≤3 detik dari penerimaan sampai balasan, API non-AI ≤1 detik. Uji buka awal dashboard tanpa cache ≤3 detik. AI ≤30 detik atau asinkron |
| NFR-006–011 | Matikan laptop dan model, ulangi transaksi dan replay. Ukur ketersediaan bulanan dari menit layanan inti berhasil dibagi menit terpantau, laporkan celah pemantauan terpisah. Target ≥99%. Latihan pemulihan harus memenuhi 24 jam dan 4 jam |
| NFR-012–020 | Periksa seluruh kontrol [keamanan](../security/SECURITY_DESIGN.md), pemisahan backup, log dan pembatasan agen. Nol akses berhasil tanpa izin |
| NFR-021–027 | Uji ponsel dan desktop, keyboard, mata uang, pesan gagal dan satu pesan sederhana. Ukur waktu pengguna sampai konfirmasi ≤10 detik |
| NFR-028–034 | Tinjau batas modul, commit, migrasi dan dokumen. Jalankan ulang semua tes inti pada tiap rilis |
| NFR-035–039 | Simulasikan kuota habis, periksa flag dan pengaturan biaya. Pastikan tidak ada peningkatan berbayar otomatis |

Gunakan korpus terpisah berlabel minimal 200 pesan dalam bahasa Indonesia termasuk nominal ambigu. Hitung persentase pesan yang seluruh kolom wajib atau keputusan klarifikasinya tepat. Target ≥98%. Kesalahan yang menyebabkan transaksi ambigu tersimpan tetap memblokir rilis.

## Keputusan

Jalankan [kasus uji](TEST_CASES.md) untuk versi sasaran dan seluruh versi sebelumnya. Simpan ID, commit, lingkungan, hasil aktual, status, bukti tersamarkan dan tiket jika gagal. Kesalahan saldo, kehilangan data dan akses ilegal diperlakukan sebagai kritis. Hentikan rilis sampai mitigasi disetujui dan tes ulang berhasil. Semua tes hitungan dan backup terjadwal yang diuji harus lulus 100%. Periksa seluruh [gerbang rilis](../product/ROADMAP.md) termasuk persetujuan pemilik. Setelah tujuh hari, rekonsiliasi cakupan pencatatan dengan target ≥90%.
