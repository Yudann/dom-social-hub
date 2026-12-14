# Setup dan upgrade Dom Social Hub

## Upgrade tambahan 11 Desember 2026

Setelah baseline, A/S, O/M/C dan validasi constraint: jalankan `20261210224412_dom_reporting_test_orders.sql`, lalu `20261210225427_dom_sandbox_payment_classification.sql`. **Keduanya sudah diterapkan pada LSP** sebagai server versions `20261210224937` dan `20261210225509`; jangan jalankan ulang. Tidak ada environment baru. Untuk LSP existing, jangan menjalankan baseline/O/M/C atau db push buta. Penandaan tiga QA historis adalah DML terverifikasi terpisah, bukan backfill berdasarkan nama. Lihat [panduan operasional](OPERATIONS_RUNBOOK.md) untuk scope laporan, rekonsiliasi dan prosedur restore yang belum diuji.

## Target dan keadaan aktual

Pemilik mengonfirmasi **LSP**, project ref `ypxnafqbeoilefllmner`, sebagai target. Project Vercel `dom-social-hub` terhubung ke repository yang dimaksud; URL Supabase pada environment Vercel cocok dengan LSP.

Pemeriksaan awal sebelum cutover 10 Desember 2026: 20 produk, 59 order, 59 pembayaran, 4 pengguna lama. Pembayaran: 32 manual paid, 21 manual pending, 6 Xendit paid, **0 Xendit pending**. Tidak ditemukan pembayaran ganda per order atau produk dengan stok/harga negatif/kategori atau station kosong.

Google provider kini aktif dan admin pertama telah di-bootstrap. Pemilik mengonfirmasi login Google, akses `/admin/users`, logout yang menutup akses, dan login ulang pada localhost lewat Incognito. Fondasi profil Google dan validasi sesi telah diterapkan live. Migration order/payment/access cutover juga sudah diterapkan atomik sebagai `dom_production_cutover`, versi server `20261210155523`. Kode baru sudah berada pada main dan domain produksi. BCA VA/QRIS sandbox, webhook dan struk/tracking diuji nyata; tidak ada dana nyata dipindahkan. Tidak ada transaksi, produk, atau akun lama yang dihapus.

## Environment

Gunakan Node.js 24 LTS. Salin `.env.example` menjadi `.env.local`; file ini diabaikan Git. Tidak ada secret yang boleh dimasukkan source, screenshot, atau chat.

| Nama variabel                   | Kegunaan / environment                                                              |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| NEXT_PUBLIC_SUPABASE_URL        | URL project yang sama untuk browser/server                                          |
| NEXT_PUBLIC_SUPABASE_ANON_KEY   | Publishable key atau legacy anon key; jangan isi service role                       |
| SUPABASE_SERVICE_ROLE_KEY       | Server saja; operasi domain dan pembacaan order terverifikasi                       |
| NEXT_PUBLIC_APP_URL             | Origin lokal atau deployment yang sedang diuji; callback Midtrans memakai nilai ini |
| MIDTRANS_ENVIRONMENT            | Isi sandbox; kode sengaja menolak production                                        |
| MIDTRANS_SERVER_KEY             | Sandbox Server Key, server saja                                                     |
| MIDTRANS_SIGNATURE_SECRET_KEY   | Sandbox Signature Secret Key, server saja                                           |
| NEXT_PUBLIC_MIDTRANS_CLIENT_KEY | Sandbox Client Key untuk script Snap                                                |
| XENDIT_SECRET_KEY               | Hanya selama rekonsiliasi histori Xendit masih diperlukan                           |
| XENDIT_WEBHOOK_TOKEN            | Verifikasi webhook histori Xendit                                                   |

`AUTH_SESSION_SECRET` tidak lagi digunakan kode upgrade. Hapus dari environment setelah rollback ke kode lama tidak dibutuhkan. Google Client ID/Secret diisi pada dashboard Supabase provider Google, bukan pada aplikasi.

Pada audit awal, variabel Midtrans belum tersedia. Saat cutover, key sandbox sudah diverifikasi dan dipasang pada production serta preview branch khusus; jangan mengganti dengan key production. Environment lokal telah dipulihkan dari project yang cocok tanpa menampilkan nilainya; jangan salin nilai itu ke dokumentasi.

## Database baru

Jangan menjalankan seluruh folder migration dengan urutan alfabet. Repository memiliki baseline manual dan migration bernama historis. Gunakan urutan berikut pada project baru yang kosong; Supabase menyediakan schema auth dan storage.

1. `001_product_module.sql`.
2. `order-migration.sql`.
3. `supabase/setup/fresh_legacy_prerequisites.sql` (lokasinya di luar folder migration).
4. `002_payment_integrity.sql`.
5. `003_cashier_realtime.sql`.
6. `004_hardy_operational_integrity.sql`.
7. `005_hardy_foreign_key_indexes.sql`.
8. `006_hardy_policy_cleanup.sql`.
9. `007_hardy_assign_product_stations.sql`.
10. `008_hardy_manage_restaurant_tables.sql`.
11. `20261019174301_payment_method_settings.sql`.
12. `20261029143000_xendit_gateway.sql` (histori fondasi RPC; jangan mengaktifkan Xendit baru).
13. `20261029180000_payment_choice_cleanup.sql`.
14. Fondasi `20261210013011_dom_auth_access.sql`.
15. `20261210021830_dom_staff_session_validation.sql` (aditif; setelah fondasi Auth, sebelum login staf).
16. Aktifkan Google, login sekali, jalankan bootstrap admin di bawah.
17. `20261210013030_dom_order_integrity.sql`.
18. `20261210013035_dom_midtrans_snap.sql`.
19. `20261210020241_dom_access_cutover.sql`.
20. `20261210161932_dom_validate_constraints.sql`, setelah pemeriksaan data lama.
21. Opsional, `supabase/seed/product_seed.sql` untuk katalog **sintetis**. Jangan gunakan seed demo pada production berisi katalog nyata.

`restaurant_tables.sql` adalah baseline alternatif dan tidak boleh dijalankan setelah migration 004. Tambahkan meja melalui admin; migration tidak mengarang 20 meja aktif di database berisi data.

## Upgrade LSP yang sudah berisi data

### Preflight dan backup

Pastikan dashboard menampilkan LSP dan ref yang tepat. Ambil backup/snapshot sesuai paket Supabase dan simpan definisi policy/grant/function lama untuk rencana pemulihan. Hentikan perubahan data selama cutover; jangan menghapus database untuk memperbaiki konflik.

Jalankan `supabase/setup/upgrade_preflight.sql`. Tinjau:

- duplikasi pembayaran per order;
- saldo/harga negatif dan master yang tidak lengkap;
- pembayaran gateway yang masih pending;
- policy Storage tambahan di luar nama historis yang telah diaudit;
- admin Google aktif sebelum cutover.

Constraint baru tidak memperbaiki diam-diam data lama yang tidak valid. Constraint berlabel NOT VALID melindungi penulisan baru; pada LSP enam constraint tersebut sudah divalidasi setelah rekonsiliasi tanpa pelanggaran, melalui `dom_validate_constraints` versi server `20261210162028` (file repo `20261210161932_dom_validate_constraints.sql`). Unique payment/pager akan menolak migration jika ditemukan konflik.

### Urutan dan status

| File repository                                 | Target / status                                                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 20261210013011_dom_auth_access.sql              | **Sudah diterapkan ke LSP**, server migration version `20261210020403`, nama `dom_auth_access`; jangan jalankan lagi |
| 20261210021830_dom_staff_session_validation.sql | **Sudah diterapkan ke LSP**, server version `20261210022003`; validasi sesi aktif untuk API/RLS                      |
| 20261210013030_dom_order_integrity.sql | **Sudah diterapkan** sebagai bagian bundle atomik dom_production_cutover, server version 20261210155523; jangan jalankan ulang |
| 20261210013035_dom_midtrans_snap.sql | **Sudah diterapkan** dalam bundle server 20261210155523 yang sama |
| 20261210020241_dom_access_cutover.sql | **Sudah diterapkan** dalam bundle server 20261210155523; akses legacy users/order anonim dicabut |

Versi server untuk fondasi dibuat oleh connector. Migration historis juga memiliki pemetaan versi berbeda. **Jangan memakai `supabase db push` atau repair history secara membabi buta.** Pada upgrade LSP gunakan isi SQL yang belum diterapkan, berurutan, dan catat versi server hasil penerapannya.

Cutover LSP sudah selesai; langkah berikut merupakan prosedur upgrade untuk target lain atau referensi operasi, bukan instruksi mengulang migration pada LSP. Siapkan Google dan admin pertama sebelum jendela cutover. Terapkan order integrity, Midtrans, dan access cutover saat trafik dihentikan, lalu rilis kode upgrade dengan environment yang lengkap. Kode lama memanggil signature RPC tunai yang berbeda; jangan membiarkan dua versi kode melayani kasir bersamaan setelah peralihan.

Backfill mengambil nama/station produk yang tersedia sekarang. Nama historis sebelum produk diganti tidak dapat dipulihkan; baris tanpa produk diberi label Menu historis. Order lama tetap menggunakan nomor/nama metode existing. Kolom created_by/recorded_by historis dibiarkan null karena pelakunya tidak dapat dibuktikan.

Migration order integrity juga merekonsiliasi label ketersediaan terhadap saldo existing (0 habis, 1–10 rendah, selebihnya tersedia), dengan status inactive dipertahankan. Ini tidak mengubah saldo atau menambah gerakan stok. Saldo awal positif dicatat terpisah dengan label upgrade; setelah rollout, edit katalog tidak dapat mengirim saldo lama dari form, dan penyesuaian stok dilakukan melalui halaman stok.

Rollback: sebelum cutover, fondasi profil dapat dibiarkan terpasang bersama aplikasi lama. Setelah cutover, utamakan forward fix dan hentikan trafik bila kontrak API tidak cocok. Jangan otomatis membuka kembali policy publik atau menghapus tabel baru. Pemulihan backup harus ditinjau terhadap transaksi yang dibuat setelah snapshot.

Hasil cutover, data QA yang dipertahankan, serta keterbatasan backup tercatat pada [CUTOVER_20261210.md](CUTOVER_20261210.md).

Mode maintenance memakai `DOM_MAINTENANCE_MODE=true` pada deployment server: storefront, staf, checkout dan webhook merespons 503 + Retry-After 60; `/api/health` tetap dapat diperiksa. Set false dan redeploy setelah SQL/config siap. Mengubah env tanpa deployment baru tidak mengubah instance Vercel yang sudah berjalan. Jalankan `npm run test:maintenance` terhadap server yang sengaja dinyalakan dalam mode ini.

Snapshot cutover tersimpan lokal pada `tmp/backups/lsp-before-cutover` (diabaikan Git): data tabel publik serta definisi fungsi/policy/grant. Ini bukan pg_dump/PITR atau backup Auth/Storage lengkap. Ambil backup platform sebelum operasi lain yang memerlukan pemulihan penuh.

## Google OAuth dan admin pertama

Rujukan: [Supabase Google OAuth](https://supabase.com/docs/guides/auth/social-login/auth-google) dan [SSR Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs).

1. Pada Google Cloud Console, siapkan OAuth consent screen dan OAuth client bertipe **Web application**. Jika masih mode Testing, masukkan akun staf penguji pada daftar test users.
2. Authorized JavaScript origins: `http://localhost:3000` serta origin deployment yang benar. Untuk domain historis: `https://dom-social.webuildy.id`.
3. Authorized redirect URI Google: **`https://ypxnafqbeoilefllmner.supabase.co/auth/v1/callback`**. Ini callback provider Supabase, berbeda dari route aplikasi.
4. Supabase LSP → Authentication → Sign In / Providers → Google: aktifkan provider dan isi Client ID/Secret dari Google Cloud. Simpan hanya di dashboard layanan.
5. Authentication → URL Configuration: Site URL adalah origin aplikasi tujuan. Tambahkan redirect allowlist:
   - `http://localhost:3000/auth/callback`
   - `https://dom-social.webuildy.id/auth/callback` jika domain ini dipakai
   - `https://<preview-host>/auth/callback` untuk preview tertentu. Gunakan host preview sebenarnya.
6. Jalankan aplikasi upgrade, buka /login, masuk dengan akun Google pemilik. Callback menukar code PKCE. Akun baru akan melihat pesan belum memiliki akses; ini perilaku yang benar.
7. Pada Authentication → Users, periksa UUID dan identitas Google akun pemilik. Buka `supabase/setup/bootstrap_admin.sql`, ganti placeholder UUID dengan UUID yang sudah diperiksa, jalankan di SQL Editor **LSP**. Script menolak akun non-Google dan menolak bootstrap kedua jika admin aktif sudah ada.
8. Masuk kembali. /admin/users menampilkan profil Google, role, dan switch aktif. Staf lain harus masuk sekali dahulu, lalu admin menetapkan role dan mengaktifkannya.
9. Untuk mengubah/menonaktifkan, edit pada /admin/users dan simpan dengan konfirmasi. Pengguna tidak dapat mengubah akses admin dirinya sendiri. Jalur server memverifikasi getUser/getClaims, memeriksa session_id terhadap auth.sessions, lalu membaca ulang profil. RLS memeriksa sesi dan profil aktif, bukan user_metadata.

Empat akun `public.users` lama tidak dikonversi otomatis dan passwordnya tidak dipakai lagi. Pemilik mencocokkan email staf secara manual setelah identitas Google terverifikasi. Tabel lama tetap tersimpan tetapi akses browser dicabut pada cutover. Riwayat transaksi tidak bergantung pada migrasi password.

Status penerimaan Auth, troubleshooting cookie, dan langkah UAT staf/deployment tersedia di [AUTH_ACCEPTANCE.md](AUTH_ACCEPTANCE.md). Bootstrap pertama sudah selesai di LSP; jangan menjalankan bootstrap ulang.

## Midtrans Snap sandbox

Rujukan resmi: [Snap integration](https://docs.midtrans.com/docs/snap-snap-integration-guide), [notification](https://docs.midtrans.com/docs/https-notification-webhooks), [access keys](https://docs.midtrans.com/docs/access-keys).

1. Pada Midtrans Merchant Administration Portal, pilih **Sandbox**. Isi Server Key, Client Key, dan Signature Secret Key pada environment yang sesuai.
2. Gunakan `MIDTRANS_ENVIRONMENT=sandbox`. Implementasi sengaja tidak menyediakan transaksi production/uang nyata. Pada dashboard Access Keys terbaru, buat Server Key khusus integrasi ini dengan Snap Checkout **Write** dan Core API **Read** untuk pembuatan token serta GET status; kemampuan refund/cancel/capture tidak dibutuhkan kode saat ini. Simpan Server Key ketika dibuat karena nilainya hanya ditampilkan sekali.

   Isi `MIDTRANS_SERVER_KEY`, `MIDTRANS_SIGNATURE_SECRET_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` langsung pada `.env.local` yang diabaikan Git. Setelah mengisi, jalankan `npm run check:payments`, lalu restart dev server. Pemeriksa hanya menampilkan status variabel; lengkap tidak berarti key/permission/provider atau webhook sudah terbukti bekerja. Signature Secret Key berbeda dari Server Key; jangan menggantinya dengan tebakan.
3. Payment notification URL:
   `https://<app-host>/api/payments/midtrans/notification`.
   Untuk domain historis, `https://dom-social.webuildy.id/api/payments/midtrans/notification`.
4. Finish redirect memakai `NEXT_PUBLIC_APP_URL/payment/return?order_id=<internal-order-uuid>`. Aplikasi juga menyediakan `POST /api/payments/midtrans/status` untuk verifikasi setelah callback popup. Return query maupun callback browser tidak dipercaya untuk menetapkan paid.
5. Kanal Snap dibatasi pada QRIS dan BCA VA. Kanal harus aktif pada merchant sandbox. Halaman kasir tetap membedakan metode manual dari gateway.
6. Setelah migration dan environment siap, buka /admin/payments, aktifkan pembayaran online serta pilihan pelanggan yang dikehendaki, klik **Simpan perubahan** satu kali. Server menolak aktivasi Midtrans jika konfigurasi sandbox belum lengkap.
7. Uji sandbox: QRIS dan BCA VA, pending, settlement, expire/cancel/deny, callback sebelum/sesudah webhook, event berulang dan nominal tidak cocok.

Dokumentasi Midtrans terkini menggunakan **Signature Secret Key** untuk SHA512 atas order_id + status_code + gross_amount + secret. Jangan menganggapnya selalu identik dengan Server Key setelah rotasi.

### Retry dan rekonsiliasi

Satu order memiliki satu reservasi provider dan token Snap. Klik berulang mengembalikan token yang sama. Menutup popup tidak membatalkan order; buka kembali token yang sama atau periksa status. Gagal final/expiry membatalkan order dan memulihkan stok tepat sekali; pelanggan membuat order baru bila ingin mencoba ulang, karena stok harus divalidasi lagi.

Jika request pembuatan token terputus dengan hasil tidak diketahui, reservasi **tidak dihapus otomatis**. Tinjau merchant dashboard dengan provider_order_id. Jangan reset referensi hanya karena Core API sementara belum menemukan transaksi: sesi Snap dapat sudah terbentuk sebelum metode pembayaran dipilih. Pemilik perlu memastikan transaksi lama telah final/diinvalidasi oleh provider sebelum tindakan pemulihan. Kasus ini tidak diklaim sebagai retry otomatis.

Late settlement setelah stok dipulihkan disimpan paid + cancelled dengan `requires_review=true`. Laporan/struk menandainya untuk rekonsiliasi kasir; aplikasi tidak menjual stok orang lain secara diam-diam. Refund/keputusan pemenuhan memerlukan tindakan pemilik melalui provider.

Xendit: tidak ada record lama dihapus. Helper dan endpoint `/api/payments/xendit/notification` tetap tersedia untuk verifikasi histori. Endpoint checkout lama mengembalikan 410 pada kode upgrade. Pertahankan key/token lama selama dibutuhkan untuk rekonsiliasi. Periksa ulang pending sebelum cutover karena hasil audit merupakan snapshot waktu pemeriksaan.

## Storage, Realtime, dan batas operasional

Cutover menyiapkan bucket product-images publik untuk baca, dengan write hanya admin Google aktif. Policy anonim lama yang teridentifikasi di LSP dihapus. Bila ada policy Storage lain, tinjau karena policy permisif digabung OR oleh Postgres.

Publikasi orders berasal dari migration 003. Staf menggunakan Supabase Realtime dengan sesi Auth/RLS. Pelanggan memakai `/api/customer/order-events`: server memeriksa cookie/UUID dan hanya meneruskan id/status/payment_status melalui SSE. Koneksi dibatasi 55 detik dan browser reconnect; polling 3 detik memulihkan status bila stream gagal. Uji latensi/kapasitas pada hosting tujuan; server SSE membutuhkan runtime Node dengan streaming.

QR meja diverifikasi di menu dan kembali di RPC. Pager 1–999 harus unik pada order aktif; hanya nomor software dicatat. Tidak ada klaim alarm fisik dipicu aplikasi.

## Pemeriksaan setelah rollout

Jalankan checklist integrasi pada TEST_RESULTS.md. Bandingkan dashboard dan kasir dengan from/to sama serta filter sumber/metode yang sama. Revenue adalah total order **paid yang dibuat pada periode**, bukan laporan arus kas berdasarkan paid_at.

Pastikan /api/health membaca data, login/logout keempat role berhasil, akses role salah ditolak, CRUD dan upload bekerja, cash/Snap masuk antrean, tracking/struk diperbarui, serta tidak ada pending gateway lama yang terabaikan. Jangan menandai layanan live lulus hanya karena build atau unit test lulus.


## Upgrade kelengkapan admin — 14 Desember 2026

Target existing: **Supabase LSP / ypxnafqbeoilefllmner**. Cocokkan project sebelum DDL. Setelah migration laporan dan sandbox classification yang sudah diterapkan, jalankan hanya tambahan ini, berurutan:

1. `20261214091236_dom_admin_workflows.sql`: menambah RPC transisi status produk dan simpan informasi pembayaran. Tidak menulis ulang saldo, rekening atau toggle existing saat migration.
2. `20261214095000_dom_case_decisions.sql`: menambah tabel keputusan kosong + index/RLS/grants dan RPC pencatatan admin. Tidak mengubah flag review atau klasifikasi order existing saat migration.
3. Deploy source yang menggunakan dua RPC tersebut, cek health/menu/guard API dan hasil smoke. Cocokkan versi server aktual dengan EXECUTION_20261214.md.

Database baru mengikuti urutan baseline/upgrade di atas terlebih dahulu; kedua file ini berada paling akhir. Jangan menjalankan ulang baseline pada LSP. Tidak ada backfill atau rename fisik, tidak ada env baru, dan tidak perlu bootstrap ulang admin.

Risiko: DDL memerlukan lock schema singkat dan UI baru bergantung pada RPC/tabel baru; deploy sebelum migration akan menghasilkan error aman. Dua migration transaksional/kompatibel dengan aplikasi sebelumnya. Jika salah satu gagal, transaksi file itu rollback; jangan hapus tabel/data atau mencampur SQL setengah jalan. Aplikasi lama tetap dapat berjalan; pertahankan tambahan schema bila rollback kode dan lakukan forward fix. Proses keputusan tidak mengeksekusi refund atau pelepasan stok.

Bukti: runner database upgrade memakai histori legacy terisi; HTTP native serta browser sintetis berada pada tests/isolated. Browser runner hanya memulai ulang cluster ber-marker terisolasi dan tidak membaca .env.local. Restore memakai target database baru dan tidak menimpa LSP.
