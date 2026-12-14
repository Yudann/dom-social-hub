# Hasil pemeriksaan Dom Social Hub

## Batch kelengkapan admin — 14 Desember 2026

Hasil terbaru dan batas bukti: [EXECUTION_20261214.md](EXECUTION_20261214.md), [native/HTTP/restore JSON](testing/admin-workflows-20261214.json), [browser JSON](testing/admin-browser-20261214.json). Bagian bertanggal di bawah mempertahankan histori. Restore SQL sintetis kini telah diuji; ini tidak menggantikan pemulihan hosted Auth/Storage.


## Verifikasi CI — 12 Desember 2026

Commit `764c020443e2265e5374ab0ad77d13701996094f` pada branch `codex/isolated-concurrency-load`: [Verify](https://github.com/Yudann/dom-social-hub/actions/runs/48678162555) **SUCCESS**, [native concurrency/mixed load Windows](https://github.com/Yudann/dom-social-hub/actions/runs/48678162707) **SUCCESS**. CI Windows memakai 30 user × 3 putaran; hasil lokal 300 alur di bawah memakai 30 × 10. Kedua sumber bukti dipisahkan dan tidak digunakan untuk menyatakan SLA hosted/provider lulus. Checkpoint dokumentasi ini tidak menjalankan ulang pengujian atau mengubah produksi.

## Konkurensi native dan mixed load terisolasi — 11 Desember 2026

PASS: PostgreSQL 17.12 native + PostgREST 16.8 + build Next.js terpisah dengan fixture Auth/gateway loopback. **15 case/410 koneksi worker**, PID berbeda dan 30 lock waiters teramati pada delapan case. Bukan PGlite dan tidak menyentuh LSP.

Mixed HTTP **30 user × 10 putaran, 300 alur, 3.000 request terukur + 8 warm-up**, 32,973 detik, sekitar 90,98 request/detik, nol error tak terduga. Hasil sesuai skenario: 180 completed/paid, 120 cancelled. Saldo/ledger, total item/order/payment dan one-payment-per-order konsisten. Seluruh saldo nonnegatif. Dua probe jaringan keluar ditolak; aplikasi tidak mencoba tujuan eksternal.

P95 lokal: checkout customer 1.023,22 ms; POS 1.493,02 ms; webhook fixture 298,99 ms; laporan 1.072,01 ms. Auth/OAuth, gateway latency, Realtime, browser rendering, cloud capacity dan soak test panjang tetap belum dibuktikan oleh angka tersebut. Semua database/run gagal maupun sukses dipertahankan dan server uji dihentikan. Tidak ada perubahan source aplikasi atau migration produksi yang diperlukan oleh temuan pengujian ini.

Rincian, koreksi plumbing harness awal, metode, versi, hash dan batas bukti: [laporan terisolasi](ISOLATED_LOAD_20261211.md), [summary JSON](testing/isolated-load-20261211.json), [reproduksi](../tests/isolated/README.md).

## Pemeriksaan lanjutan 11 Desember 2026

- Lint tanpa warning, typecheck/build Next 16.5.1, domain 10 test dan seluruh PostgreSQL regression lulus pada batch lanjutan.
- Fixture database >10.000 order membuktikan agregat lengkap, paid-only, scope QA, batas WIB, pagination, filter sumber dan penolakan EXECUTE anon/authenticated. Reservasi sandbox menandai is_test pada transaksi yang sama; browser tidak diberi kewenangan klasifikasi.
- Dua migration diterapkan pada LSP, server `20261210224937` dan `20261210225509`. Tiga order cutover ditandai; hash seluruh bidang order lama (tanpa kolom baru) dan payment identik sebelum/sesudah. Jumlah awal batch 62/62; pembacaan kemudian 63 order karena aktivitas lain, bukan fixture database yang seluruhnya di-rollback. Tidak ada order live dibuat/dihapus oleh HTTP smoke batch ini.
- RPC laporan langsung pada LSP memisahkan dua paid QA Rp20.000 dari operasional. Scope all = operasional + uji; detail dibatasi 50 sementara total tetap penuh. Ini verifikasi database live, bukan sesi Google admin pada browser agen.
- Playwright Chromium fixture komponen asli: laporan 390/1440 piksel lulus scope/submit/preset/pagination/tanpa overflow halaman; Kitchen/Bar lulus paid-only, station snapshot, pager dan pemulihan setelah PATCH 409. Struk tunai menampilkan kembalian Rp3.000 dan label QA; pemeriksaan provider 503 memulihkan tombol. Respons error sengaja dimock; bukan bukti provider gagal nyata atau suara perangkat. Fixture dihapus sebelum build.
- Production server lokal: **21 HTTP checks PASS**, termasuk guard rekonsiliasi; maintenance gate enam route dan health terpisah PASS. Hasil CI/deployment remote dicatat pada checkpoint setelah push.
- Pemilik melaporkan UAT cashier/kitchen/bar, pencabutan akses, serta tambah/edit/upload/varian berhasil di produksi. Dicatat OWNER-REPORTED. Pencocokan data sementara belum lengkap; pemilik meminta tidak melanjutkan pertanyaan/UAT interaktif saat ini. Tidak ada klaim agen mengamati semua aksi tersebut.
- Realtime staf mendapat pemulihan berkala/fokus/online dan explicit refresh setelah aksi board. Belum menjadi bukti multi-sesi live, latency SLA atau load.
- Fixture Snap komponen asli: kegagalan script memulihkan tombol dan retry; onSuccess/onPending/onError/onClose masing-masing meminta verifikasi server lalu tracking. Empat checkout/verifikasi sintetis diintersep, nol panggilan provider. Client mengirim hanya orderId, tanpa nominal/paid. Ini tambahan bukti UI terkontrol; cancel/deny provider nyata tetap pending.
- Kode 7054b5b: CI branch 48668680984 dan main 48669036038 SUCCESS; deployment dpl_FezBJ22nqvWGoiWPiA88BysG2mnY READY. **21 HTTP checks produksi PASS**, health 200/database connected. Count/paid/revenue RPC LSP cocok dengan query independen.
- WebKit 27.2 Windows/emulasi: menu/search, cart bertahan setelah refresh, QR invalid, guard privat, lebar 390/1440 tanpa overflow PASS pada production server lokal. Ini bukan Safari/iPhone asli.
- Firefox 162.0 menjalankan rangkaian publik yang sama dan PASS, termasuk cart setelah refresh; tidak membuat order/tagihan. Bukti ini tidak mencakup login/CRUD/Snap/board seluruh browser atau perangkat sentuh nyata.
- Console Firefox mencatat penolakan cookie __cf_bm dari host gambar Storage dan warning font preload. Alur fungsional di atas tetap lulus; hasil ini tidak disebut console bersih dan bukan bukti masalah sesi Google. Cookie value tidak dibaca/disimpan. Perlu dibedakan dari error aplikasi/hydration.
- Probe 30 request HTTP baca bersamaan lokal: 0 error, p50 533 ms, p95 607 ms, maksimum 613 ms. Scope hanya /menu,/api/health,/login, satu burst, database kecil. Belum membuktikan 30 pengguna alur campuran, contention atau SLA lengkap.

Panduan rekonsiliasi/backup dan status per tahap: OPERATIONS_RUNBOOK.md dan EXECUTION_20261211.md. Pengujian historis di bawah tetap dicatat menurut checkpoint asal.

Tanggal: 10 Desember 2026. Host Windows, Node.js 24.15.0. Baseline a227507. Hasil ini memisahkan pengujian otomatis, observasi UI, pemeriksaan statis, dan layanan live. Tidak ada pembayaran uang nyata. Transaksi QA sandbox yang benar-benar dibuat dijelaskan pada checkpoint produksi berikut.

## Penerimaan produksi dan Midtrans sandbox

Cutover produksi disetujui pemilik. Main sudah dirilis di https://dom-social.webuildy.id. O/M/C diterapkan atomik sebagai `dom_production_cutover` server 20261210155523. Enam constraint histori divalidasi oleh server migration 20261210162028 setelah preflight menghasilkan nol pelanggaran; tidak ada constraint Dom yang tertunda.

- Pemilik mengonfirmasi login Google admin, /admin/users, serta logout yang menutup akses pada HTTPS produksi. Screenshot akun tanpa akses juga diterima; akun penguji dipertahankan.
- Browser Chromium produksi membuat dua pesanan customer QA, tanpa nomor telepon: BCA VA dan QRIS, masing-masing Rp10.000. Snap menampilkan kedua kanal setelah parameter QRIS diperbaiki ke other_qris. Simulator resmi menghasilkan settlement; LSP menyimpan paid dan struk menampilkan Lunas.
- Log request Vercel membuktikan webhook publik POST /api/payments/midtrans/notification HTTP 200 untuk pending/settlement. Duplikasi settlement dikirim ulang dua kali HTTP 200; signature palsu 401; nominal salah dengan signature valid 400. Notifikasi pending lama yang masih signed diterima untuk verifikasi authoritative; pembayaran tetap paid.
- Expiry nyata diuji melalui order customer API dengan body total/price 1 dan paid; server tetap menghasilkan pending dan total Rp10.000. Harness server memakai reservasi unik dan token Snap satu menit (durasi normal aplikasi tetap 60 menit). Provider expire diterima webhook; cancelled/failed dan stock_restored_at tersimpan. Dua replay expiry HTTP 200 tidak menambah stok lagi.
- Satu payment per order tetap terjaga. Ledger produk QA memuat saldo awal 5, tiga pengurangan masing-masing 1, dan satu pemulihan expiry 1; saldo akhir 3, produk QA inactive. Dua order paid QA diakhiri completed melalui RPC berurutan agar tidak tertinggal pada antrean. Order ketiga berakhir cancelled/failed melalui webhook expiry.
- Event Supabase → SSE guest benar-benar diterima pada browser; payload hanya id/status/payment_status. UI/struk berubah Processing lalu Completed tanpa reload. Ini bukti satu alur, bukan SLA latensi atau load test.
- Dari perangkat tanpa cookie, history endpoint mengembalikan []; stream ditolak 404; tidak ada data QA yang bocor dari halaman order. Uji ini menemukan error umum halaman privat/missing; kini batas not-found ditangani secara khusus dan gangguan database tetap dibedakan. Next streaming dapat memakai HTTP 200 untuk UI not-found; endpoint Snap untuk order tidak tersedia mengembalikan 404.
- Perbandingan snapshot membuktikan 59 order, 59 payment, 87 item, 4 users dan 2 profiles sebelum cutover tetap ada dengan nilai bidang lama yang sama. Saldo 20 produk asli tidak berubah; label stok direkonsiliasi. Sesudah QA terdapat 62 order, 62 payment, dan satu tambahan produk QA nonaktif. **Dua payment QA total Rp20.000 adalah simulasi dan ikut ringkasan paid, bukan penerimaan uang nyata.**
- HTTP otorisasi produksi awal: 18 pemeriksaan PASS. Regresi tambahan checkout/status untuk order tidak valid: HTTP 404, sehingga rangkaian menjadi 20 pemeriksaan, lulus pada production server lokal dan produksi 847c06c setelah rilis perbaikan.
- Gate maintenance diuji aktual: halaman/staf/checkout/webhook 503, Retry-After 60/no-store, health JSON tetap terpisah. Domain publik terbukti 503 sebelum SQL dan kembali normal setelah rilis.

Screenshot lokal (diabaikan Git): output/playwright/production-qris-paid-mobile.png dan production-qris-completed-mobile.png. Probe provider terpisah DOM-QA-* juga dibuat dan disimulasikan; probe itu bukan order LSP. Backup adalah snapshot tabel publik dan definisi schema/policy/grant lokal, bukan pg_dump/PITR atau backup Auth/Storage penuh. Rincian operasional di CUTOVER_20261210.md.

## Penerimaan Google Auth localhost

Checkpoint 10 Desember 2026: pemilik mengonfirmasi login Google dan akses `/admin/users` lewat Incognito, kemudian logout menutup akses dan login ulang berhasil sesuai langkah UAT. Ini observasi pemilik, bukan browser automation agen. Connector LSP membuktikan identitas Google, admin aktif, dan sesi nyata. Endpoint Auth settings menunjukkan Google aktif.

Permintaan aktual lokal tanpa cookie: `/api/auth/me` 401, `/api/admin/users` 403, `/admin/users` 307 ke `/login?error=session`. Database membuktikan RLS profiles aktif, anon tidak dapat SELECT, authenticated tidak dapat UPDATE profiles atau memanggil RPC role, dan RPC session tidak dapat dipanggil anon. RPC LSP juga menolak penurunan role admin sendiri dan role tidak valid dalam transaksi yang di-rollback, tanpa perubahan akses tersimpan. Tes PostgreSQL default deny/self-lockout/revoked session tetap lulus.

Login normal sempat HTTP 431 sementara tanpa cookie HTTP 200; header cookie sintetis 18 KB mereproduksi 431. Incognito berhasil menurut pemilik. Cookie browser asli tidak diukur, sehingga penyebab cookie tertentu belum dibuktikan. Log hydration dengan atribut `bis_*` mengarah ke ekstensi. Tidak ada bypass pemeriksaan sesi atau peningkatan batas header sebagai perbaikan.

Ini checkpoint localhost sebelum cutover; penerimaan produksi di atas menambah bukti callback dan hardening. Perubahan role/penonaktifan empat role dan expiry alamiah belum diuji lengkap. Lihat AUTH_ACCEPTANCE.md.

## Pemeriksaan otomatis

| Perintah          | Hasil terakhir          | Cakupan dan batas                                                                                                          |
| ----------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| npm run lint      | PASS                    | ESLint seluruh source                                                                                                      |
| npm run typecheck | PASS                    | next typegen dan tsc; versi Next.js 16.5.1                                                                                 |
| npm test          | PASS, 9 test            | metadata produk/stok awal, signature, fraud/status, nominal, tanggal WIB, revenue, cart varian, ownership                  |
| npm run test:db   | PASS                    | baseline dan 6 migration baru pada PostgreSQL PGlite, dengan fixture Auth/Storage                                          |
| npm run test:http | PASS, 20 pemeriksaan    | request aktual Next.js: API tanpa sesi/legacy cookie, route guard, callback OAuth error, invalid webhook/stream, guest POS |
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
- Pembuatan order dengan source cashier oleh guest → 403. Rangkaian HTTP smoke ini tidak membuat order.
- Checkout/status Midtrans dengan id tidak valid → 404; berbeda dari kegagalan konfigurasi/gateway 503.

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

## Audit awal layanan sebelum cutover (historis)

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
- Saat audit awal, policy permisif legacy dan Storage anonim masih ada. Kini C sudah diterapkan, sebagaimana postflight di atas.

## Pemeriksaan statis

Panduan Next.js versi terpasang dibaca sebelum coding dan dibaca ulang setelah upgrade. Auth Google/SSR dan Midtrans Snap/notification merujuk dokumentasi resmi terkini.

Kode server-only, jalur role, constraint/grants, shared WIB/report metrics, histori provider, dan pemulihan stok ditinjau. Pemeriksaan statis tidak dihitung sebagai kelulusan integrasi.

## UAT dan konfigurasi yang masih diperlukan

| Area        | Tindakan / bukti yang belum ada                                                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Google      | Login/logout admin localhost dan HTTPS produksi dikonfirmasi; tersisa perubahan/nonaktif empat role dan expiry alami                                          |
| Admin/staf  | Uji UI tambah/ubah/nonaktif produk, kategori, varian, upload WebP Storage, stok masuk/keluar, meja/QR, role/simpan/penonaktifan                                                            |
| Midtrans    | BCA/QRIS pending/settlement, webhook, signature/mismatch/replay lulus live; expiry provider nyata lulus; tersisa cancel/deny nyata, tutup/retry popup dan variasi urutan callback/webhook |
| Operasional | Cash POS/QR customer, uang diterima/kembalian, pager collision, station campuran order-level, suara dan notifikasi, struk                                                                  |
| Realtime    | SSE guest/status/struk dan cookie perangkat salah lulus live; tersisa staf Realtime/suara, reconnect berkepanjangan dan pengukuran latensi/load                                                                                                    |
| Reporting   | Cocokkan dashboard/Reports/kasir pada rentang/source/metode sama dengan data UAT                                                                                                           |
| NFR         | Multi-connection stock contention, 30 pengguna, SLA response/event/checkout/webhook/report, Safari/Firefox/touch, availability 95%, backup restore                                         |
| Rollout     | Cutover main + O/M/C + validasi constraint selesai; backup restore dan seluruh UAT operasional belum terbukti                                                                          |

Panduan field, URL dan urutan ada pada SETUP.md. PDF sumber tidak diedit. CI workflow disertakan; kelulusan CI remote harus dibuktikan terpisah dari hasil lokal.
