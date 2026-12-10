# Hasil pemeriksaan Dom Social Hub

Tanggal: 10 Desember 2026. Host Windows, Node.js 24.15.0. Baseline a227507. Hasil ini memisahkan pengujian otomatis, observasi UI, pemeriksaan statis, dan layanan live. Tidak ada transaksi customer/merchant nyata dibuat untuk mengklaim kelulusan.

## Penerimaan Google Auth localhost

Checkpoint 10 Desember 2026: pemilik mengonfirmasi login Google dan akses `/admin/users` lewat Incognito, kemudian logout menutup akses dan login ulang berhasil sesuai langkah UAT. Ini observasi pemilik, bukan browser automation agen. Connector LSP membuktikan identitas Google, admin aktif, dan sesi nyata. Endpoint Auth settings menunjukkan Google aktif.

Permintaan aktual lokal tanpa cookie: `/api/auth/me` 401, `/api/admin/users` 403, `/admin/users` 307 ke `/login?error=session`. Database membuktikan RLS profiles aktif, anon tidak dapat SELECT, authenticated tidak dapat UPDATE profiles atau memanggil RPC role, dan RPC session tidak dapat dipanggil anon. RPC LSP juga menolak penurunan role admin sendiri dan role tidak valid dalam transaksi yang di-rollback, tanpa perubahan akses tersimpan. Tes PostgreSQL default deny/self-lockout/revoked session tetap lulus.

Login normal sempat HTTP 431 sementara tanpa cookie HTTP 200; header cookie sintetis 18 KB mereproduksi 431. Incognito berhasil menurut pemilik. Cookie browser asli tidak diukur, sehingga penyebab cookie tertentu belum dibuktikan. Log hydration dengan atribut `bis_*` mengarah ke ekstensi. Tidak ada bypass pemeriksaan sesi atau peningkatan batas header sebagai perbaikan.

Penerimaan ini belum membuktikan OAuth akun kedua, perubahan role/penonaktifan live, expiry alamiah, callback deployment, atau hardening tabel legacy sebelum cutover. Lihat AUTH_ACCEPTANCE.md.

## Pemeriksaan otomatis

| Perintah          | Hasil terakhir          | Cakupan dan batas                                                                                                          |
| ----------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| npm run lint      | PASS                    | ESLint seluruh source                                                                                                      |
| npm run typecheck | PASS                    | next typegen dan tsc; versi Next.js 16.5.1                                                                                 |
| npm test          | PASS, 9 test            | metadata produk/stok awal, signature, fraud/status, nominal, tanggal WIB, revenue, cart varian, ownership                  |
| npm run test:db   | PASS                    | baseline dan 5 migration baru pada PostgreSQL PGlite, dengan fixture Auth/Storage                                          |
| npm run test:http | PASS, 18 pemeriksaan    | request aktual Next.js: API tanpa sesi/legacy cookie, route guard, callback OAuth error, invalid webhook/stream, guest POS |
| npm run build     | PASS, Next.js 16.5.1    | Build awal 16.3.6 dan build 16.5.1 lulus; perubahan sesi terakhir diperiksa ulang pada checkpoint akhir                    |
| npm audit         | PASS, 0 vulnerabilities | Setelah pembaruan Next.js 16.5.1 dan dependency kompatibel; bukan jaminan tidak ada kerentanan yang belum terdaftar        |
| git diff --check  | PASS                    | Tidak ditemukan whitespace error; berkas perubahan dinormalisasi ke LF                                              |

### Domain tests

1. Signature SHA512 memerlukan secret dan input persis; signature palsu atau gross_amount diubah ditolak.
2. settlement/capture + fraud accept menjadi paid; challenge menunggu; deny/cancel/expire/failure gagal.
3. Nominal harus rupiah bulat dalam representasi valid dan sama dengan nominal server.
4. Hari WIB berubah pada 17:00 UTC, tanggal akhir inklusif, bulan/tanggal tidak valid dan rentang terbalik ditolak.
5. Order completed yang belum paid tidak masuk revenue; ringkasan per metode dan best sellers konsisten.
6. Cart memisahkan varian tetapi batas stok dihitung bersama.
7. Perangkat berbeda tidak membaca order baru; POS memerlukan staf; UUID order lama tetap kompatibel.
8. Patch metadata mengabaikan stock/status/id dari form lama dan menerima perubahan parsial; harga pecahan ditolak.
9. Stok awal produk harus bilangan bulat nonnegatif dan station wajib valid.

### Database tests

PGlite menjalankan PostgreSQL di proses uji tanpa koneksi LSP. Fixture mengganti uuid_generate_v4 dengan gen_random_uuid dan menyediakan schema Auth/Storage minimal. Migration publikasi Realtime 003 tidak diuji sebagai layanan dalam PGlite.

Bukti yang dijalankan:

- Upgrade atas fixture berisi akun login lama, order paid, item, meja dan pembayaran Xendit mempertahankan referensi serta nominal; akun lama tidak otomatis menjadi profil Google.
- Snapshot nama/station di-backfill dari master existing. Label stok nol yang keliru direkonsiliasi tanpa mengubah saldo atau membuat gerakan stok fiktif.
- Form katalog dengan saldo lama tidak mengubah stock/status, ledger atau snapshot transaksi ketika nama produk diperbarui melalui RLS admin.
- Profil baru role null/active false, pengguna tidak bisa self-promote; admin sendiri tidak boleh kehilangan akses.
- Pencabutan auth.sessions menutup akses RLS walau claim JWT lama masih digunakan.
- Cutover tanpa admin Google ditolak dan di-rollback; cutover dengan identitas Google fixture berhasil.
- Harga/varian dari database, product_name/variant_name/price snapshot tersimpan.
- Stok kurang menolak order dan seluruh perubahan transaksi dibatalkan.
- Tahap pengerjaan sebelum paid serta lompatan status ditolak.
- Manual payment ganda ditolak, paid tersimpan atomik dengan order.
- Tunai kurang/kosong ditolak tanpa mengubah order/payment; nominal diterima, total dan pelaku konfirmasi tersimpan.
- Kasir tidak dapat mengubah varian; admin dapat mengganti nama/harga dan menonaktifkan tanpa mengubah snapshot penjualan atau saldo. Checkout varian nonaktif ditolak.
- Reservasi gateway pertama tunggal, pemanggilan berikutnya tidak membuat reservasi kedua.
- Nominal gateway salah ditolak; expiry berulang memulihkan stok sekali.
- Late paid setelah release dipertahankan dan flagged; pending/failed berikutnya tidak menurunkan paid.
- Request checkout replay mengembalikan id yang sama; payload berbeda ditolak; saldo tidak dikurangi ulang.
- Pager aktif ganda ditolak; penghapusan aman memulihkan saldo sekali; saldo negatif ditolak.
- Role anon tidak dapat enumerate order, update produk, atau mengeksekusi RPC privileged.
- Google fixture tanpa role tidak membaca order atau mengubah profil.
- Cashier tidak mengubah katalog; Storage menolak anon/cashier dan mengizinkan admin fixture.
- CRUD kategori melalui RLS admin dan penolakan nama kosong diuji.
- Seed sintetis dijalankan dua kali: tetap 20 produk dan 20 nomor meja unik.

PGlite menserialisasi koneksi dalam satu proses. Ini membuktikan hasil transaksi dan validasi, **bukan** bukti lock contention PostgreSQL multi-koneksi atau SLA 30 pengguna.

### HTTP smoke

Request dilakukan terhadap server lokal yang berjalan. Tidak ada cookie Auth valid dikirim; cookie HMAC legacy palsu diabaikan.

- /api/auth/me → 401.
- /api/auth/login dan Xendit checkout → 410.
- API admin/users, stocks, payment-settings → 403.
- Manual confirm → 403; update status tanpa sesi → 401; delete order tanpa admin → 403.
- Midtrans notification tanpa signature → 401.
- Stream tanpa id valid → 400.
- Semua area staf → 307 /login?error=session.
- OAuth error callback → 307 /login?error=oauth.
- Pembuatan order dengan source cashier oleh guest → 403. Tidak ada order live dibuat.

## Observasi browser

Checkpoint lanjutan memakai komponen ProductCatalog/VariantEditor asli pada route fixture lokal sementara, dua produk sintetis dan respons Supabase mock. Pada 390×844 dan 1440×900: pencarian case-insensitive berdasarkan deskripsi, kombinasi kategori, hasil kosong, reset, simpan/batal varian, serta pemulihan setelah toggle gagal lalu berhasil lulus. Route fixture dihapus setelah pemeriksaan. Skrip reproduksi ada di `tests/ui/README.md`; ini bukan bukti akses admin Google live.

Browser awal menemukan nested button pada DialogTrigger dan hydration error. Dialog produk/kategori/order kini memakai prop render Base UI; pengujian ulang katalog tidak menunjukkan hydration error. Satu console resource 403 sengaja berasal dari mock gagal untuk menguji pemulihan UI. Tabel mobile memakai scroll horizontal di dalam tabel. Tidak ada overflow halaman pada fixture yang lebarnya dibatasi viewport.

Playwright CLI, Chromium lokal:

- Login pada 390×844: brand, tombol Google, tautan menu tampil tanpa overflow.
- Pesan akun tanpa akses pada /login?error=access diamati pada 1440×900; ini state UI, bukan bukti login Google berhasil.
- /menu membaca katalog LSP; pencarian Lemon Tea mengurangi hasil sesuai input.
- Tambah menu → cart; jumlah dinaikkan menjadi 2, total Rp24.000, lalu refresh mempertahankan jumlah.
- Checkout menampilkan nama, telepon opsional, lokasi tanpa meja, opsi bayar di kasir.
- QR /menu?table=999999 menampilkan error meja dan tidak menawarkan lanjut checkout.
- Snapshot browser menangkap label aria yang keliru saat pengembangan; sudah diperbaiki dan snapshot berikutnya menampilkan label normal.
- Warning smooth-scroll diperbaiki dengan data-scroll-behavior pada html.
- Selama editing/Fast Refresh ada reload dan satu stream navigasi terputus pada terminal dev. Hasil tersebut tidak dipakai sebagai bukti stream Realtime berhasil. Pemeriksaan produksi berikutnya menampilkan menu tanpa console error/warning.

Pemeriksaan production server lokal (next start) sesudah build juga menampilkan menu pada 390×844, console 0 error/0 warning, dan /api/health 200 dengan productCount=20. HTTP smoke diulang terhadap production server lokal.

Data katalog existing pada screenshot menampilkan foto minuman untuk Crispy Chicken Mayo Rice. Tidak ada aset makanan pengganti yang terverifikasi dalam repository; kurasi foto/menu perlu dilakukan pemilik melalui admin setelah login aktif. Data live tidak diganti dengan gambar tebakan.

Artefak lokal (diabaikan Git): output/playwright/login-mobile.png, login-access-desktop.png, dan menu-production-mobile.png. Pengamatan ini tidak mencakup UI admin/staf yang memerlukan akun Google aktif.

## Pemeriksaan live Supabase/Vercel

Pemilik mengonfirmasi LSP. Target URL environment Vercel cocok dengan ref ypxnafqbeoilefllmner. Nama/target variabel ditinjau tanpa menampilkan secret.

- Auth settings API mengembalikan googleEnabled=false.
- Belum ada auth.users atau admin Google saat diperiksa.
- Variabel Midtrans belum ada pada Vercel yang diperiksa.
- Migration dom_auth_access berhasil pada LSP, version server 20261210020403.
- Migration dom_staff_session_validation berhasil pada LSP, version server 20261210022003. RPC validasi sesi tidak dapat dieksekusi anon/authenticated; sesi tidak dikenal menghasilkan false.
- Setelah migration: profiles RLS=true; anon SELECT=false; authenticated INSERT/UPDATE=false; trigger terpasang.
- Jumlah order/payment/legacy users tetap 59/59/4.
- Data baseline: 20 produk, pembayaran manual paid 32, manual pending 21, Xendit paid 6, Xendit pending 0.
- Tidak ada pembayaran ganda per order atau produk invalid pada preflight.
- Advisor security memberi dua INFO rls_enabled_no_policy untuk customers/payments. Akses browser pada payments memang ditolak; customers adalah tabel legacy. [Penjelasan advisor](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
- Policy permisif legacy dan Storage anonim masih ada di live sampai cutover. Implementasi hardening **belum boleh disebut telah aktif di production**.

## Pemeriksaan statis

Panduan Next.js versi terpasang dibaca sebelum coding dan dibaca ulang setelah upgrade. Auth Google/SSR dan Midtrans Snap/notification merujuk dokumentasi resmi terkini.

Kode server-only, jalur role, constraint/grants, shared WIB/report metrics, histori provider, dan pemulihan stok ditinjau. Pemeriksaan statis tidak dihitung sebagai kelulusan integrasi.

## UAT dan konfigurasi yang masih diperlukan

| Area        | Tindakan / bukti yang belum ada                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Google      | Provider/bootstrap/login/logout admin localhost dikonfirmasi; tersisa akun kedua tanpa role, perubahan/nonaktif empat role, expiry dan callback deployment                                          |
| Admin/staf  | Uji UI tambah/ubah/nonaktif produk, kategori, varian, upload WebP Storage, stok masuk/keluar, meja/QR, role/simpan/penonaktifan                                                            |
| Midtrans    | Sandbox keys + signature key, webhook HTTPS, token popup QRIS/BCA, pending/paid/failed/expired, callback sebelum/sesudah webhook, retry/tutup popup, bad signature dan mismatch end-to-end |
| Operasional | Cash POS/QR customer, uang diterima/kembalian, pager collision, station campuran order-level, suara dan notifikasi, struk                                                                  |
| Realtime    | Event Supabase → staf/SSE guest, reconnect, cookie perangkat salah, latensi pada Vercel                                                                                                    |
| Reporting   | Cocokkan dashboard/Reports/kasir pada rentang/source/metode sama dengan data UAT                                                                                                           |
| NFR         | Multi-connection stock contention, 30 pengguna, SLA response/event/checkout/webhook/report, Safari/Firefox/touch, availability 95%, backup restore                                         |
| Rollout     | Migration O/M/C dan kode baru dirilis dalam satu jendela cutover setelah admin Google siap; belum deploy produksi                                                                          |

Panduan field, URL dan urutan ada pada SETUP.md. PDF sumber tidak diedit. CI workflow disertakan; kelulusan CI remote harus dibuktikan terpisah dari hasil lokal.
