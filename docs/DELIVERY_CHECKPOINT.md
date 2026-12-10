# Checkpoint implementasi Dom Social Hub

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
