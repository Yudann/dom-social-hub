# Peta pekerjaan tersisa Dom Social Hub

## Hasil eksekusi — 14 Desember 2026

Status yang berlaku: [CURRENT_STATUS.md](CURRENT_STATUS.md). Bukti rilis: [EXECUTION_20261214.md](EXECUTION_20261214.md). Pemetaan awal di bawah tabel ini dipertahankan sebagai baseline historis.

| ID | Status setelah eksekusi | Batas / bukti |
| --- | --- | --- |
| F01 | IMPLEMENTED | Filter aktif/nonaktif/semua, RPC admin locked, reaktivasi tanpa perubahan saldo/ledger; DB/HTTP/browser sintetis |
| F02 | IMPLEMENTED | Detail rekening/instruksi + toggle satu simpan atomik; payload lama kompatibel; DB/HTTP/browser |
| F03 | IMPLEMENTED | Link dan halaman privasi perangkat; browser |
| F04 | IMPLEMENTED · pencatatan keputusan | Note/resolve/reopen, alasan/referensi, actor/snapshot, append-only/replay; bukan refund otomatis |
| F05 | IMPLEMENTED | Klasifikasi cash/POS dengan alasan dan histori; sandbox tidak menjadi operasional |
| R01 | FIXED | Referensi form sebelum await; submit/reset browser |
| R02 | FIXED | Feedback clipboard ditolak dan QR gagal, pemulihan QR; browser sintetis |
| R03 | IMPLEMENTED WITH BOUNDARY | Cache unggahan per File dan UUID create tetap selama form hidup; setelah reload periksa katalog. Tidak menghapus aset yang hasil commit-nya belum pasti |
| R04 | IMPLEMENTED · guided recovery | Panduan creating/404/timeout + catatan bukti; tidak reset reservasi atau membuat charge baru |
| S01 | IMPLEMENTED | Saldo termasuk nonaktif, ledger 50/halaman, filter produk/tanggal WIB, nama/fallback pelaku |
| S02 | IMPLEMENTED | Nama/email dicari server, 50/halaman, hasil di luar batas kosong dengan total benar |
| S03 | IMPLEMENTED | Order admin/kasir 50/halaman + pencarian/filter server; board paid aktif keyset tanpa ceiling 10.000 |
| S04 | IMPLEMENTED | Rekonsiliasi berhalaman, filter kasus/tanggal/referensi/UUID, seluruh catatan keputusan dapat dicari |
| D01 | VERSIONED ADDENDUM | PDF addendum v1.1 5 halaman dibuat/render diperiksa; PDF sumber v1.0 tetap histori |
| D02 | EXTERNAL · kurasi pemilik | Inventaris 21 menu pada MENU_ASSET_REVIEW.csv siap; tidak mengganti foto dengan tebakan |
| D03 | DOCUMENTED | SOP order campuran, ready/completed, creating dan penanganan review pada runbook |
| D04 | CONSOLIDATED | CURRENT_STATUS menjadi matriks tunggal; matriks lama diarsipkan dan materi terkait menunjuk status terkini |
| V01 | LOCAL RESTORE PASS / HOSTED EXTERNAL | pg_dump/restore baru, 19 tabel/970 baris, schema/data/izin cocok; hosted Auth/Storage byte files tidak tercakup |
| V02 | EXTERNAL / PARTIAL | Fallback/reconnect software tersedia; delivery/suara perangkat/multi-sesi hosted tidak diklaim dari fixture |
| V03 | EXTERNAL / PARTIAL | BCA/QRIS/expiry live terdahulu, callback/race/replay fixture tersedia; deny/cancel kanal nyata belum penuh |
| V04 | LOCAL PASS / HOSTED EXTERNAL | 15 kasus native/410 worker dan 30 user/90 alur baru; SLA, soak/availability hosted tidak disimpulkan |
| V05 | BROWSER SUBSET / PHYSICAL EXTERNAL | UI browser sintetis dan subset lintas engine terdahulu; cetak/scan/Safari perangkat asli perlu perangkat |
| V06 | FIXTURE PASS / OAUTH CYCLE EXTERNAL | Sesi not_after terlewati ditolak; siklus refresh Google alami jangka panjang tidak diklaim |

## Baseline pemetaan sebelum implementasi


Tanggal: **14 Desember 2026 WIB**. Baseline `main/3b792bb`. Dokumen ini adalah daftar pelaksanaan berikutnya berdasarkan kode, matriks dan bukti yang tersedia. Cakupannya pemetaan; belum mengimplementasikan gap di bawah. Tidak ada pengujian baru, penulisan database atau perubahan konfigurasi layanan pada checkpoint ini.

Status **IMPLEMENTATION GAP** berarti kontrol/alur belum tersedia; **LIMITED** berarti fitur bekerja dengan batas yang disebutkan; **STATIC FINDING** perlu reproduksi sebelum dinyatakan bug; **OPTIONAL** memerlukan kebutuhan operasional; **VERIFY ONLY** berarti implementasi/bukti parsial sudah ada dan tidak dihitung sebagai fitur yang belum dibangun.

Prioritas **P1**: selesaikan pada batch fitur berikutnya; **P2**: kelengkapan operasional setelah fondasi; **P3**: skala/polish bersyarat. Tidak ada bukti baru pada pemetaan ini yang menetapkan incident kritis P0. Label ini bukan klaim seluruh aplikasi bebas bug.

## A. Fitur dan pengalaman pengguna

| ID | Prioritas/status | Keadaan dan dampak | Hasil yang harus tersedia | Dependensi |
| --- | --- | --- | --- | --- |
| F01 | P1 · IMPLEMENTATION GAP | Soft-deactivate tersedia, tetapi katalog admin memakai query yang menyembunyikan inactive. Produk tidak dapat ditemukan/diaktifkan kembali melalui UI | Daftar aktif/nonaktif/semua, aksi reaktivasi admin, empty/error/loading yang jelas; publik tetap menyembunyikan nonaktif | Jalur status eksplisit; jangan mengembalikan stock/status stale ke patch metadata |
| F02 | P1 · LIMITED | Pengaturan pembayaran baru menyimpan toggle. Kolom rekening/instruksi dibaca tetapi tidak dapat diedit dari admin | Jika pembayaran manual dipakai: form bank/nama/nomor rekening/instruksi, validasi server, satu tombol simpan untuk keseluruhan pengaturan | Tetap pisahkan informasi rekening dari secret gateway; kanal online tetap Snap |
| F03 | P1 · IMPLEMENTATION GAP | Baris Privasi pesanan menampilkan chevron tetapi tidak punya Link/handler | Halaman/penjelasan privasi terhubung dan sesuai identitas perangkat; atau informasi statis tanpa isyarat navigasi | Kebijakan cookie perangkat, histori legacy UUID dan bantuan kasir |
| F04 | P2 · OPTIONAL / LIMITED | Rekonsiliasi bisa memeriksa status tetapi belum mencatat/menutup keputusan review | Bila dibutuhkan: jenis keputusan, alasan/bukti, admin pelaksana, waktu, daftar kasus selesai; operasi idempoten dan histori keputusan | Definisikan pemenuhan/penanganan dana; jangan sekadar menghapus flag requires_review |
| F05 | P2 · OPTIONAL | Penandaan QA cash/POS masih melalui SQL pemilik setelah ID/bukti dicocokkan | Bila diperlukan rutin: jalur klasifikasi admin dengan alasan/konfirmasi, indikator pada order, perubahan metrik dapat ditelusuri | Marker is_test existing dan tiga scope laporan; client/customer tidak boleh mengklasifikasikan |

F01 adalah kelengkapan lifecycle; kemampuan nonaktifkan sudah ada. F02 bersyarat pada penggunaan metode manual. F04/F05 bukan klaim kewajiban tambahan SRS atau izin membuat refund otomatis. Bahasa alternatif dan toggle notifikasi pelanggan tidak dianggap hilang: UI memang menyatakan Indonesia dan otomatis.

## B. Robustness yang perlu ditindaklanjuti

| ID | Prioritas/status | Bukti statis | Tahapan penanganan dan kriteria selesai |
| --- | --- | --- | --- |
| R01 | P1 · STATIC FINDING | RestaurantTablePage.create mengakses event.currentTarget.reset() setelah await createRestaurantTable | Reproduksi submit sukses; simpan referensi elemen form sebelum await bila masalah terkonfirmasi. Satu meja tersimpan, pesan UI sesuai hasil, form pulih tanpa submit ulang yang membuat duplikasi |
| R02 | P2 · STATIC FINDING | Copy link dan show QR pada RestaurantTablePage melakukan await tanpa penanganan gagal lokal | Simulasikan clipboard ditolak/generasi QR gagal; berikan feedback dan pemulihan. Ini belum merupakan bukti fungsi QR normal gagal |
| R03 | P2 · LIMITED / OPTIONAL | Upload gambar terjadi sebelum insert/update produk; service tidak menyediakan kompensasi bila penyimpanan produk kemudian gagal | Reproduksi kegagalan tahap kedua; tentukan pencatatan/pemulihan file baru yang belum direferensikan. Jangan menghapus gambar lama atau aset yang masih dipakai; transaksi lintas Storage/DB tidak dianggap atomik |
| R04 | P2 · LIMITED | Reservasi Snap yang hasil pembuatannya tidak pasti dipertahankan untuk mencegah tagihan aktif ganda; belum ada recovery operasional terpandu | Susun langkah cek provider/referensi dan aksi admin yang aman untuk keadaan yang dapat dibuktikan. Timeout/404 sesaat tidak menjadi alasan reset. Otomasi baru memerlukan aturan provider dan bukti idempotensi |

R01/R02/R03 memerlukan reproduksi terarah ketika batch implementasi dimulai. Pemetaan kode tidak dicatat sebagai pengujian lulus/gagal. R04 merupakan batas konservatif yang disengaja, bukan alasan melonggarkan integritas pembayaran.

## C. Batas penelusuran data dan skala

| ID | Prioritas/status | Batas aktual | Penyelesaian yang dapat dipilih |
| --- | --- | --- | --- |
| S01 | P2 · LIMITED | Halaman stok hanya menampilkan 30 gerakan terakhir; pelaku ditampilkan sebagai potongan UUID. Produk nonaktif tidak muncul pada daftar saldo | Pagination stabil, filter produk/tanggal, nama pelaku bila relasinya tersedia, snapshot/fallback histori yang jelas. Saldo/ledger existing tidak ditulis ulang |
| S02 | P3 · LIMITED | GET /api/admin/users limit 500 tanpa pagination | Pagination/search server-side saat jumlah profil membutuhkannya; seluruh profil terjangkau tanpa menaikkan batas tak terkendali |
| S03 | P3 · LIMITED | getOrders maksimum 10.000, dipakai daftar staf. Ringkasan laporan sudah lengkap melalui RPC, detail laporan admin 50/halaman | Pagination/filter server-side daftar admin/kasir; pastikan board mengambil order aktif relevan. Jangan menyatakan revenue terpotong: agregat sudah diperbaiki |
| S04 | P2/P3 · LIMITED | Rekonsiliasi hanya 50 pending/review tertua, total ditampilkan dan pengguna diarahkan ke dashboard provider untuk sisanya | Pagination dan filter status/umur/kode order; setiap kasus bisa dicari di aplikasi tanpa menghilangkan daftar tertua |

S02/S03 adalah kebutuhan skala, bukan kegagalan yang dibuktikan pada volume saat ini. S01/S04 langsung berkaitan dengan kemampuan menelusuri histori/kasus operasional.

## D. Dokumentasi, konten dan keputusan operasional

| ID | Prioritas/status | Yang masih diperlukan | Kriteria selesai |
| --- | --- | --- | --- |
| D01 | P2 · DOCUMENTATION | PDF SRS/SDD belum direvisi; addendum menjelaskan perbedaan model/nama/transport | Revisi/versioning yang jelas, diagram dan teks dicocokkan ke kode; jangan mengklaim PDF sinkron sebelum dibaca/render ulang |
| D02 | P2 · CONTENT | Kesesuaian foto/nama/deskripsi menu perlu kurasi pemilik; pernah terlihat foto tidak sesuai item | Daftar aset/menu yang disetujui, update melalui admin dan periksa tampilan publik. Jangan mengganti foto dengan tebakan |
| D03 | P2 · OPERATIONS | Koordinasi Kitchen/Bar untuk order campuran dan keputusan kasus review harus mudah diikuti staf | SOP kapan menandai ready/completed, siapa memutuskan review, contoh normal dan pengecualian; model tetap order-level |
| D04 | P2 · DOCUMENTATION | Beberapa tabel audit lama masih memuat pending yang sudah digantikan tambahan bukti | Satu ringkasan current status dengan tautan bukti per kebutuhan; bagian historis diberi label jelas, bukan dibuang atau ditulis sebagai hasil terbaru |

Checkpoint branch/main sudah diperbarui. D04 adalah konsolidasi redaksi seluruh matriks/materi lama agar pembaca tidak perlu menggabungkan beberapa tambahan status secara mental.

## E. Bukti/kesiapan yang tersisa — bukan gap fitur

Prioritas berikut dicatat untuk kelengkapan. Pemilik menyatakan UAT yang sudah dilakukan cukup untuk saat ini; tidak ada permintaan login/UAT tambahan pada checkpoint ini. Label OWNER-REPORTED tetap dipertahankan.

| ID | Status/cakupan yang belum terbukti penuh | Bukti yang sudah ada | Tindakan berikutnya bila diperlukan |
| --- | --- | --- | --- |
| V01 | VERIFY ONLY · restore backup | Runbook dan snapshot public/schema; belum backup lengkap Auth/Storage atau restore | Inventarisasi cakupan backup, target terisolasi, restore dan cocokkan relasi/RLS/Auth/objek; jangan menimpa LSP |
| V02 | VERIFY ONLY · Realtime staf/suara/reconnect panjang | SSE guest live; fallback staf; alur HTTP station dan fixture UI | Multi-sesi, koneksi terputus/kembali, event duplikat, akses dicabut saat subscription hidup, suara perangkat |
| V03 | VERIFY ONLY · variasi provider nyata | BCA/QRIS/expiry sandbox live; signature/nominal/replay; callback dan race fixture | Cancel/deny, tutup/retry popup serta variasi callback/webhook pada sandbox sesuai kemampuan kanal; tidak mengaktifkan uang nyata |
| V04 | VERIFY ONLY · hosted SLA/soak/availability | Native concurrency 15 case/410 koneksi dan mixed HTTP 30 user/300 alur lulus | Soak lebih lama, arrival rate terukur, ukuran data representatif, monitoring latency/availability lingkungan yang disetujui |
| V05 | VERIFY ONLY · seluruh browser/perangkat/alur staf | Chromium subset, WebKit/Firefox publik, konfirmasi akses/katalog pemilik | Safari/perangkat sentuh nyata, scan/cetak QR, UI POS/board/CRUD lengkap jika dibutuhkan; tidak mengulangnya sebagai syarat pekerjaan independen |
| V06 | VERIFY ONLY · expiry sesi alami | Login/logout/nonaktif dikonfirmasi pemilik; session-revocation DB dan guard API diuji | Tunggu/siapkan skenario pada lingkungan terisolasi; jangan merusak sesi admin produksi untuk demo |

Konkurensi stok native dan mixed load lokal **sudah selesai sesuai cakupannya**, bukan backlog pengujian yang perlu diulang. Pengukuran fixture Auth/gateway tidak menaikkan status SLA layanan hosted.

## Urutan eksekusi yang disarankan

| Batch | Isi | Dependency | Bukti penerimaan |
| --- | --- | --- | --- |
| 1 · Katalog | F01 + hubungan produk nonaktif pada S01 | Jalur query admin/public dan transisi status aman | Nonaktif → ditemukan admin → aktif kembali; saldo, varian dan snapshot transaksi tidak berubah |
| 2 · Pembayaran manual | F02 bila digunakan | Validasi payload/admin dan save settings | Seluruh field tersimpan satu aksi; form gagal tidak mengaku berhasil; checkout Snap tetap konsisten |
| 3 · UX pelanggan/meja | F03 + reproduksi R01/R02 | Kontrak privasi dan elemen form | Semua affordance mempunyai aksi jelas, meja tidak tersimpan ganda setelah retry/reset, feedback QR/clipboard sesuai hasil |
| 4 · Penelusuran | S01 + S04 | Filter/pagination stabil dan relasi pelaku/histori | Baris lama/kasus >limit dapat ditemukan; totals tidak berubah saat ganti halaman |
| 5 · Recovery pembayaran | F04 + R04; F05 opsional | Aturan keputusan yang tidak menciptakan tagihan atau fulfilment ganda | Keputusan tercatat, otorisasi admin dan idempotensi terbukti; paid/stok/riwayat tetap benar |
| 6 · Robustness/skala | R03 + S02/S03 bila dibutuhkan | Hasil reproduksi dan ukuran data | Kegagalan lintas layanan dapat dipulihkan; daftar lengkap dapat ditelusuri |
| 7 · Konsolidasi | D01–D04 | Perilaku final batch terkait | Status terkini, diagram dan panduan tidak bertentangan; PDF direvisi hanya bila cakupan edit dijalankan |
| Terpisah | V01–V06 sesuai kebutuhan | Lingkungan/perangkat/provider yang sesuai | Bukti aktual dengan batas pengujian yang jujur |

Untuk setiap batch implementasi: periksa source/schema → desain perubahan kompatibel → migration tambahan jika perlu → implementasi → pengujian yang relevan → dokumentasi → commit/push **main** setelah pemeriksaan. Tidak menjalankan ulang migration lama, menghapus histori atau mengubah sandbox ke uang nyata.

## Bukti source utama

- F01: `src/app/admin/products/page.tsx`, `src/services/product.service.ts`, `src/validation/product.schema.ts`.
- F02: `src/components/admin/PaymentSettingsClient.tsx`, `src/app/api/admin/payment-settings/route.ts`, `src/services/payment-settings.service.ts`.
- F03: `src/app/account/settings/page.tsx`.
- F04/R04/S04: `src/app/admin/reconciliation/page.tsx`, `src/components/admin/VerifyPaymentButton.tsx`, `src/app/api/payments/midtrans/checkout/route.ts`.
- R01/R02: `src/components/table/RestaurantTablePage.tsx`.
- R03: `src/services/image.service.ts`, `src/services/product.service.ts`.
- S01: `src/app/admin/stocks/page.tsx`.
- S02: `src/app/api/admin/users/route.ts`.
- S03: `src/lib/order-server.ts`, `src/lib/report-server.ts`.
- F05/D03/V01: `docs/OPERATIONS_RUNBOOK.md`; bukti lain pada `docs/TEST_RESULTS.md`, `docs/ISOLATED_LOAD_20261211.md` dan `docs/KESESUAIAN_DOKUMEN.md`.

## Batas produk yang tetap dipertahankan

Tidak otomatis menambahkan status per item, inventory bahan/resep, akun pelanggan lintas perangkat, ekspor laporan, audit trail umum, analitik lanjutan atau PWA offline yang dikecualikan cakupan. Catatan keputusan rekonsiliasi, bila dibuat, hanya untuk proses itu. Pager adalah pencatatan nomor; alarm fisik perlu protokol/perangkat dan bukan fitur software yang diklaim selesai. Refund otomatis, laporan cashflow paid_at dan aktivasi uang nyata bukan pekerjaan tersembunyi yang dianggap telah disetujui.

Daftar ini mencakup gap yang berhasil diidentifikasi pada pemeriksaan saat ini; tidak memberi jaminan semua kemungkinan bug telah ditemukan.
