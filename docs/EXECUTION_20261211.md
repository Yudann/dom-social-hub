# Pelaksanaan lanjutan — 11 Desember 2026 WIB

Status repository 14 Desember 2026: branch aktif **main** setelah fast-forward batch pengujian/dokumentasi hingga `3afcc1c`. Status branch kerja pada bagian 11–12 Desember adalah histori. Daftar gap implementasi aktual dipisahkan dari sisa pengujian pada [FEATURE_BACKLOG.md](FEATURE_BACKLOG.md).

## Pembaruan checkpoint — 12 Desember 2026

Pengujian native/mixed load selesai pada branch `codex/isolated-concurrency-load`, commit `764c020` sudah di-push. CI [native Windows](https://github.com/Yudann/dom-social-hub/actions/runs/48678162707) dan [Verify](https://github.com/Yudann/dom-social-hub/actions/runs/48678162555) SUCCESS. Hasil lokal 15 case/410 koneksi dan 300 alur tersedia pada [laporan terisolasi](ISOLATED_LOAD_20261211.md). Tidak ada perubahan aplikasi/migration/dependency produksi pada batch ini. Tahap 8 lulus dalam cakupan lokal terisolasi; kebutuhan hosted SLA/soak/Realtime dan tahap 9 restore tetap terbuka. Keterangan baseline/branch di bawah merupakan histori pelaksanaan 11 Desember, bukan branch aktif saat ini.

Baseline `847c06c`, repository Yudann/dom-social-hub, Supabase LSP `ypxnafqbeoilefllmner`. Branch kerja `codex/operational-acceptance`. Sandbox tetap wajib, akun serta histori dipertahankan. Dokumen ini adalah checkpoint berjalan; status tidak mengklaim seluruh SRS selesai.

## Tahapan dan kriteria keluar

| Tahap | Cakupan | Kriteria keluar | Status |
| --- | --- | --- | --- |
| 0 | Bukti aktual, kasus uji, penandaan QA | Bukti lama/baru dibedakan; hanya ID QA terverifikasi ditandai | SELESAI: marker/ACL/hash live diverifikasi |
| 1 | Role dan pencabutan akses | Empat role, API, sesi dan RLS diuji | OWNER-REPORTED produksi untuk akses role/nonaktif; expiry/subscription pending |
| 2 | Katalog, varian, gambar, stok, meja | CRUD/penolakan/error melalui Google session nyata | OWNER-REPORTED tambah/edit/upload/varian; stok/meja/error lengkap pending |
| 3 | POS/tunai/manual/pager | Nominal, kembalian, snapshot, stok dan pelaku cocok | DB/struk fixture PASS; UI POS live pending |
| 4 | Kitchen/Bar | Paid-only, station, urutan, koordinasi campuran | DB + UI fixture PASS; koordinasi staf nyata pending |
| 5 | Realtime/suara/reconnect | Multi-sesi, pencabutan akses, reconnect dan event duplikat | Guest subset PASS sebelumnya; staf pending |
| 6 | Snap failure dan rekonsiliasi | Cancel/deny/retry/unknown dan urutan callback dibuktikan | BCA/QRIS/expiry/replay live + empat callback/script retry fixture PASS; cancel/deny nyata pending |
| 7 | Laporan lengkap dan scope QA | >10.000 order, agregat penuh, detail paginasi, periode WIB | DB >10.000 + RPC LIVE + UI fixture PASS; UI Google agen belum diamati |
| 8 | NFR | Pengukuran multi-koneksi/load/browser | Native multi-backend 15 case + mixed HTTP 30 user/300 alur PASS; hosted/provider SLA, soak dan browser penuh pending |
| 9 | Restore | Pemulihan diuji pada target terisolasi | PENDING akses/target backup |
| 10 | Regresi/dokumentasi/Git | Checks lulus, bukti tercatat, commit/push terverifikasi | KODE 7054b5b MAIN/CI/DEPLOY PASS; pembaruan bukti akhir dicommit terpisah |

## Pencocokan bukti UAT

Pemilik melaporkan cashier/kitchen/bar berhasil membuka area sesuai role dan menolak area lain; penonaktifan menutup halaman dan identitas staf. Pemilik juga melaporkan tambah/edit/upload/varian berhasil. Ini konfirmasi pengguna, bukan observasi browser agen. Pemeriksaan LSP berikutnya masih memperlihatkan profil penguji role null/nonaktif dan tidak menemukan produk dengan nama QA UAT. Pemilik kemudian menegaskan pengujian dilakukan di domain produksi dan meminta pertanyaan/UAT interaktif dihentikan sementara. Konfirmasi diterima sebagai OWNER-REPORTED, batas pencocokan tetap dicatat; tidak ada akun dihapus dan bagian independen diteruskan.

## Rencana migration laporan

Struktur existing: orders/item/payment tetap memakai tabel yang sama, created_at menentukan cohort WIB, payment_status paid menentukan nilai penjualan. getOrders lama membatasi daftar 10.000 dan report view memberi peringatan; total besar tetap dapat terpotong bila dihitung dari daftar.

Migration `20261210224412_dom_reporting_test_orders.sql` menambah orders.is_test default false, index scope/tanggal/id, dan dom_sales_report service-role-only. Fungsi menghitung seluruh cohort di database dan hanya mengirim 50 detail per halaman. Verifikasi sesi/role tetap dilakukan server aplikasi; fungsi juga menolak pelaku yang bukan admin/cashier aktif dengan identitas Google. Anon/authenticated tidak memperoleh EXECUTE.

Urutan: uji upgrade berisi histori → uji >10.000 order/WIB/QA/RPC grants → preflight LSP → terapkan migration tambahan → tandai tiga QA terverifikasi secara transaksi terpisah → postflight hash bidang historis → deploy aplikasi kompatibel → uji UI. Tidak menjalankan ulang O/M/C. Default false mempertahankan data lama; tidak menebak berdasarkan nama. Order baru dari checkout tidak menerima is_test dari browser. Uji berikutnya harus ditandai oleh jalur server pemilik yang terverifikasi.

Risiko: lock ALTER singkat (lock_timeout 5 detik), pembuatan index, query agregasi periode besar. Migration gagal me-rollback seluruh DDL. Jangan membuka grant publik atau menghapus baris untuk pemulihan. Rollback aplikasi masih dapat membaca kolom tambahan; utamakan forward fix. Penanda dapat dikoreksi secara terverifikasi tanpa mengubah nominal/status/ledger.

## Bukti lokal batch laporan

- Domain: 10 test lulus, termasuk scope dan validasi pagination.
- PostgreSQL PGlite: seluruh upgrade/regresi lulus; fixture baru 10.005 paid + unpaid/QA/batas WIB membuktikan total utuh dan halaman terakhir tetap benar.
- Belum merupakan bukti multi-koneksi PostgreSQL, OAuth/Storage UI atau SLA layanan.

## Hasil penerapan dan fixture tambahan

Migration laporan diterapkan LSP server `20261210224937`; tiga QA diberi marker melalui DML terverifikasi. Hash bidang lama orders `52a17bc962d4f8131895a7f244c9c0f8` dan payments `26ebe638d205f7ff9d50325cd14f2ffb` identik sebelum/sesudah. Pada snapshot itu tetap 62 order/payment; pembacaan berikutnya 63 order mengikuti aktivitas lain. Tidak menandai order tambahan tanpa bukti.

Migration `20261210225427_dom_sandbox_payment_classification.sql`, LSP `20261210225509`, menambah wrapper reservasi sandbox dan marker atomik. Konfigurasi server tetap menolak non-sandbox; tidak ada env baru atau tagihan baru dari wrapper. RPC laporan/reservasi baru tidak dapat dieksekusi anon/authenticated.

Fixture browser laporan (390/1440), board Kitchen/Bar dan struk tunai/QA lulus dengan komponen asli. Fixture Snap juga lulus script gagal → retry dan empat callback onSuccess/onPending/onError/onClose → POST verifikasi server → tracking; request client hanya orderId. Empat token sintetis/empat verifikasi diintersep browser, nol panggilan provider nyata. Ini tidak membuktikan cancel/deny atau retry provider nyata. Semua route fixture sudah dihapus sebelum build.

Halaman rekonsiliasi dan SOP ditambahkan; tidak ada reset token/referensi, perubahan paid dari client, refund otomatis atau tombol hapus histori. Staf board/daftar mendapat recovery fokus/online/berkala; board membaca ulang setelah aksi sukses. HTTP lokal 21 checks dan maintenance gate lulus. Lint/domain/database/type/build lulus; remote CI/deploy diverifikasi setelah push.

## Checkpoint rilis kode

Commit implementasi `7054b5bea8d812c4d33a56e425c6326a26362fe0` di-push pada codex/operational-acceptance. CI branch [48668680984](https://github.com/Yudann/dom-social-hub/actions/runs/48668680984) sukses sebelum fast-forward main. CI main [48669036038](https://github.com/Yudann/dom-social-hub/actions/runs/48669036038) juga sukses. Tidak ada force push/history rewrite. Vercel project/repository/production branch diverifikasi ulang sebelum push main.

Deployment produksi kode tersebut `dpl_FezBJ22nqvWGoiWPiA88BysG2mnY` READY, domain https://dom-social.webuildy.id. HTTP produksi **21 checks PASS** dan health 200/status ok/database connected. Verifikasi agregat LSP terhadap query independen menghasilkan count/paid/revenue cocok; tiga QA asli tetap ada. Rekonsiliasi/UI laporan pada sesi Google agen tidak diklaim teramati.

WebKit 27.2 runtime kompatibel diunduh ke cache pengujian (tanpa menambah dependency repository). Pada production server lokal 3191: menu/search, viewport 390/1440 tanpa overflow, cart setelah refresh, invalid QR dan guard halaman privat PASS. Ini WebKit Windows/emulasi, bukan perangkat iPhone atau Safari asli.

Firefox 162.0 diuji dengan rangkaian publik yang sama dan seluruh hasil PASS pada 390/1440. Cart bertahan setelah refresh; tidak membuat order. Ini memperluas bukti lintas engine pada alur publik, tidak membuktikan OAuth/Storage/Snap/board semua browser atau perangkat sentuh fisik. Browser CLI dan server uji ditutup; dev server pemilik tidak dihentikan.

Console Firefox memberi catatan cookie Cloudflare __cf_bm dari gambar Storage ditolak domain dan preload font tidak segera digunakan. Tidak mengklaim console bersih; nilai cookie tidak diperiksa. Tidak ada bypass cookie/Auth atau perubahan grant sebagai respons terhadap catatan browser tersebut.

Probe lokal 30 request baca bersamaan ke /menu, /api/health dan /login: 0 error, p50 533 ms, p95 607 ms, maksimum 613 ms. Tidak ada penulisan/order/tagihan. Ini satu burst HTTP lokal dengan database LSP dan data kecil; **bukan** penerimaan SRS 30 pengguna lengkap, throughput berkelanjutan, browser rendering, checkout/webhook/report SLA atau contention PostgreSQL. Script tests/read-load.mjs menolak host non-loopback.

## Kebutuhan eksternal

Pembaruan setelah permintaan pengujian terisolasi: runtime PostgreSQL/PostgREST portabel kini disiapkan di tmp tanpa installer/Docker. Konkurensi native dan mixed HTTP sudah dijalankan mandiri, tidak lagi terhalang ketiadaan psql/docker pada PATH. Lihat ISOLATED_LOAD_20261211.md untuk hasil dan batas fixture. Tidak ada perubahan/penulisan/deployment produksi pada batch pengujian ini.

Login penguji telah dinyatakan siap; lingkungan UAT sedang dicocokkan. Host belum menyediakan docker/psql pada PATH ketika diperiksa, sehingga contention dan restore nyata tidak dinyatakan lulus. Tidak membuat project/branch layanan berbayar tanpa otorisasi biaya. Availability memerlukan periode observasi, bukan hasil satu kali health check.
