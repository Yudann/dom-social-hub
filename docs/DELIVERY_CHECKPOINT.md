> **Checkpoint terkini:** [EXECUTION_20261214.md](EXECUTION_20261214.md) dan [CURRENT_STATUS.md](CURRENT_STATUS.md). Bagian bertanggal di bawah adalah histori; status sebelum cutover tidak berlaku sebagai status produksi sekarang.

# Checkpoint implementasi Dom Social Hub

## Status terkini — 14 Desember 2026

Pemetaan tindak lanjut diperluas pada [REMAINING_WORK.md](REMAINING_WORK.md): 5 item fitur (termasuk opsi), 4 robustness/temuan statis, 4 batas skala, 4 dokumentasi/operasional dan 6 cakupan verifikasi. Ini pemetaan saja; tidak menjalankan implementasi/migration/UAT tambahan. Pengujian native/mixed load yang sudah lulus tetap dicatat selesai sesuai cakupannya.

Branch aktif **main**. Pengujian `764c020` dan checkpoint `3afcc1c` sudah digabung fast-forward dan di-push ke origin/main. Pemeriksaan baseline `3afcc1c`: lokal/remote sama dan bersih, [Verify main](https://github.com/Yudann/dom-social-hub/actions/runs/48996662348) serta [native/load main](https://github.com/Yudann/dom-social-hub/actions/runs/48996662240) SUCCESS, deployment produksi dari SHA yang sama READY. Perubahan pengujian/dokumentasi tidak mengubah source aplikasi atau migration.

Gap implementasi kini dipisahkan dari sisa pengujian pada [FEATURE_BACKLOG.md](FEATURE_BACKLOG.md): lifecycle produk nonaktif, form informasi pembayaran manual, navigasi privasi pelanggan, serta pengembangan lanjutan penutupan review rekonsiliasi. Sandbox tetap target. Bagian berikut merupakan histori bertanggal; penyebutan branch/pending pada checkpoint lama tidak menggantikan status terbaru ini.

## Checkpoint dokumentasi — 12 Desember 2026

Branch aktif `codex/isolated-concurrency-load`, commit pengujian `764c020443e2265e5374ab0ad77d13701996094f` sudah di-push ke repository Yudann/dom-social-hub. Working tree diperiksa bersih sebelum pembaruan dokumen ini. Kode aplikasi pada main tetap `91402a5`; batch pengujian tidak mengubah source aplikasi, migration/dependency atau deployment produksi.

Konkurensi native PostgreSQL lulus 15 case/410 koneksi worker. Load terisolasi 30 virtual user/300 alur/3.000 request terukur lulus dengan nol pelanggaran integritas. [CI native/load Windows](https://github.com/Yudann/dom-social-hub/actions/runs/48678162707) dan [CI Verify](https://github.com/Yudann/dom-social-hub/actions/runs/48678162555) sama-sama SUCCESS untuk commit tersebut, diperiksa ulang pada checkpoint ini.

Rincian dan batas fixture ada pada [laporan terisolasi](ISOLATED_LOAD_20261211.md). Status di bagian historis berikut mengikuti tanggal pemeriksaannya; keterangan multi-koneksi/load yang masih pending telah diperbarui oleh bukti native terisolasi tersebut. SLA hosted/provider, soak test panjang, Realtime, suara/perangkat fisik dan restore backup belum dinyatakan lulus. Pembayaran tetap sandbox dan seluruh histori dipertahankan.

## Keadaan terkini — 11 Desember 2026

Bagian bertanggal 10 Desember di bawah adalah histori checkpoint, bukan instruksi untuk mengulang cutover. Main produksi 847c06c menjadi baseline batch `codex/operational-acceptance`. Upgrade laporan/QA diterapkan di LSP, ringkasan penuh + detail paginasi, reservasi Snap sandbox bertanda uji atomik, halaman rekonsiliasi, pemulihan pembaruan staf dan label QA struk disiapkan. Domain 10, DB >10.000, lint/type/build, HTTP 21, maintenance dan fixture UI laporan/board lulus lokal. Hash bidang order lama/payments sebelum/sesudah klasifikasi identik. Status commit/push/deploy batch dicatat setelah pemeriksaan selesai pada EXECUTION_20261211.md.

Pemilik mengonfirmasi UAT role dan katalog di produksi, kemudian meminta pertanyaan interaktif dihentikan sambil melanjutkan bagian independen. Bukti diberi label OWNER-REPORTED; tidak mengganti bukti agen. Load multi-koneksi, SLA, browser lain, backup restore, suara, cancel/deny dan seluruh variasi retry tetap tidak diklaim lulus. Rincian langkah/risiko/versi: OPERATIONS_RUNBOOK.md.

Tanggal: 10 Desember 2026. Baseline a227507; workspace aktif C:\YUDAN\KULIAH\Semester 7\dom-social-hub. Branch awal main; working tree awal bersih. Remote fetch/push https://github.com/Yudann/dom-social-hub.

## Audit dan rencana

SRS 35 halaman dan SDD 59 halaman tersedia; kebutuhan FR-01–FR-14, NFR, kamus data, matriks, serta diagram relevan ditinjau. PDF sumber dipertahankan.

- READY: katalog, QR, cart persisten, fondasi checkout atomik, notifikasi dan health.
- MODIFY: Auth/RLS, pembayaran, snapshot/stok, antrean paid, dashboard dan Reports.
- BUILD: profil/role dan UI staf, varian, pager, regresi.

Checkpoint implementasi: Auth/data → staf → Midtrans → varian/pager/stok → reporting/operasional → pengujian/dokumentasi → review/commit/push.

## Yang sudah konkret

Google SSR/callback dan API role, admin/users, migration bertambah, Snap sandbox dengan reservasi/verifikasi server, histori Xendit, stock ledger/release once, varian dan snapshot, pager unik, order workflow paid/sequential, laporan WIB bersama, device ownership dan Realtime–SSE bridge, seed sintetis serta CI lokal disiapkan.

Next.js dinaikkan dari 16.3.6 ke 16.5.1 setelah audit security; React tetap 19.2.8. @supabase/ssr versi tetap untuk cookie SSR; PGlite dev-only untuk uji PostgreSQL terisolasi. Key localStorage historis tetap dipertahankan.

## Live dan rollout

Pemilik mengonfirmasi LSP (ypxnafqbeoilefllmner). Environment Vercel cocok. Saat audit awal Google provider disabled dan auth.users=0. Checkpoint Auth berikutnya: Google provider aktif, admin pertama terverifikasi dan akses localhost/login/logout berhasil dikonfirmasi pemilik. Midtrans env belum terverifikasi tersedia. Fondasi profiles serta validasi sesi diterapkan live (server versions 20261210020403 dan 20261210022003), dengan RLS/grants diverifikasi dan jumlah order/payment/users lama tetap 59/59/4.

Migration order/payment/access cutover belum diterapkan. Cutover memiliki guard admin Google. Perubahan berada di codex/srs-sdd-alignment agar main tidak memicu peralihan produksi sebelum konfigurasi siap.

## Hasil pemeriksaan

Baseline lint lulus; seluruh hasil akhir dan batas pengujian pada TEST_RESULTS.md. Domain, PostgreSQL/RLS dan HTTP smoke lulus. Npm audit setelah pembaruan 0 vulnerabilities. Build akhir Next.js 16.5.1 lulus, termasuk perubahan validasi sesi. Production server lokal: HTTP smoke 18 pemeriksaan lulus, health 200 dan menu mobile tanpa console error/warning. Secret scan 128 path perubahan tidak menemukan nilai key lokal. Commit/push dilakukan setelah review akhir.

## Langkah eksternal berikutnya

Checkpoint berikutnya atas permintaan lanjut: edit nama/harga varian dan recovery error diselesaikan; filter pencarian/kategori admin dihubungkan ke data aktual, empty/reset/count disediakan, dan header foto tabel diselaraskan. DialogTrigger produk/kategori/order diperbaiki dari nested button yang ditemukan browser menjadi render composition Base UI. Pengujian database menambah penolakan tunai kurang/kosong, pencatatan nominal/pelaku dan perlindungan snapshot varian. Fixture browser lokal memeriksa interaksi pada mobile/desktop dengan API mock; bukan bukti login staf live. Materi belajar admin ditulis ulang agar tidak mengajarkan formula revenue dan alur stok lama.

Checkpoint lanjutan: edit metadata produk dipisahkan dari saldo stok agar form yang dibuka sebelum penjualan tidak menimpa saldo baru. Validasi input membuang stock/status dari patch metadata; UI mengarahkan penyesuaian ke halaman stok. Regresi domain bertambah menjadi 9 test. Uji PostgreSQL atas histori terisi membuktikan akun lama tidak mendapat role Google otomatis, referensi Xendit/meja/snapshot tetap terbaca, dan rekonsiliasi label stok tidak mengubah saldo. Migration O masih berupa berkas upgrade yang belum diterapkan live.

Google dan bootstrap admin pertama sudah dikonfirmasi. Lanjutkan UAT akun kedua/role/expiry dan konfigurasi callback deployment; siapkan Midtrans sandbox/environment/webhook, jalankan O/M/C dalam maintenance window dengan deployment kode baru, lalu UAT serta uji beban. Detail tepat pada SETUP.md. Goal keseluruhan belum dapat disebut selesai sebelum integrasi eksternal tersebut diverifikasi.

## Commit implementasi

Kode dan pengujian: 6c07ae8091b4b840759303241634eac30d8e4de3. Dokumentasi dicatat pada commit berikutnya pada branch yang sama. Hasil push diverifikasi terpisah setelah commit dokumentasi.

## Persiapan Midtrans setelah penerimaan Auth

Akun penguji dipertahankan; screenshot penolakan akses staf diterima. Pemeriksaan environment lokal menemukan key Midtrans belum tersedia. Template sandbox ditambahkan hanya pada .env.local yang diabaikan Git. Perintah npm run check:payments disiapkan untuk melaporkan kelengkapan tanpa menampilkan nilai secret. Migration O/M/C dan aktivasi online belum dilakukan; kredensial serta URL webhook publik harus disiapkan sebelum UAT provider.

## Cutover produksi sandbox disetujui

Pemilik mengonfirmasi cutover produksi dengan Midtrans tetap sandbox. Key sandbox terbukti membuat token Snap HTTP 201; browser menampilkan BCA VA, simulator resmi mencapai settlement, GET status/nominal/signature cocok. Ini probe provider sintetis Rp10.000, bukan pesanan LSP. Vercel CLI yudann dan project/repository diverifikasi; preview G84RoND8F4UhNX4yj11oTRaqvGdo READY. Snapshot baris publik dan definisi schema/policy/grant disimpan lokal di tmp/backups/lsp-before-cutover yang diabaikan Git; bukan pg_dump/PITR atau backup Auth/Storage lengkap. Mode DOM_MAINTENANCE_MODE menghentikan storefront, staf, checkout dan webhook dengan 503/Retry-After selama peralihan; health tetap dapat diperiksa. Migration baru hanya dijalankan setelah maintenance produksi terverifikasi.

## Migration produksi diterapkan

O/M/C diterapkan atomik di LSP sebagai dom_production_cutover versi 20261210155523 setelah domain produksi terbukti 503 dengan Retry-After. Postflight mempertahankan 59 order, 59 payment, 87 item, 20 produk, 4 users dan 2 profiles; 0 snapshot item kosong; 18 saldo awal ledger berlabel. Anon tidak dapat membaca users/orders atau mengubah produk; anon tidak dapat membuat order lewat RPC dan authenticated tidak dapat mengeksekusi konfirmasi pembayaran. QRIS Snap diperbaiki menjadi enabled_payments other_qris sesuai dokumentasi provider. Rilis pemulihan mode normal dilanjutkan setelah verifikasi ini.

## Hasil cutover dan UAT sandbox

Main sudah dirilis ke domain produksi setelah persetujuan pemilik. Pemilik mengonfirmasi login/logout Google admin HTTPS. Browser produksi membuat dua order QA BCA VA/QRIS Rp10.000 masing-masing; simulator resmi dan webhook menghasilkan paid/settlement, struk Lunas, Realtime–SSE memutakhirkan status tanpa reload. Replay/signature palsu/nominal salah dan pending terlambat diuji. Produk QA nonaktif, kedua order completed, saldo asli 20 produk tidak berubah; data historis 59 order/payment tetap utuh. Dua paid QA Rp20.000 adalah simulasi dan ikut ringkasan paid. Validasi enam constraint selesai melalui server migration 20261210162028. Dokumen CUTOVER_20261210.md merangkum bukti, snapshot lokal, versi migration, dan UAT/NFR yang tersisa; goal penuh belum diklaim selesai.

Expiry nyata tambahan: order QA ketiga dibuat via API customer dengan percobaan total/price 1 dan paid dari client, tetapi server menyimpan pending/Rp10.000. Harness server memakai reservasi unik dan sesi Snap satu menit. Provider expire menghasilkan webhook cancelled/failed, stock_restored_at, dan satu pemulihan stok; dua replay tidak mengulang pemulihan. Kini ada 62 order/payment (59 historis + 3 QA), dua QA paid completed dan satu expired cancelled; produk QA tetap nonaktif dengan saldo 3. Perapian not-found, status selesai dan CTA expiry diperiksa sebelum rilis akhir.
