# Eksekusi kelengkapan Dom Social Hub — 14 Desember 2026

## Lingkup dan hasil

Baseline repository `main/8b0b964`, remote `Yudann/dom-social-hub`. Working tree bersih saat mulai; pekerjaan dilakukan pada clone aktif `C:\YUDAN\KULIAH\Semester 7\dom-social-hub`. Branch tetap **main**, histori dipertahankan dan staging memakai path eksplisit. Pengguna meminta eksekusi backlog mandiri, tanpa UAT tambahan, tetap sandbox dan tanpa menghapus histori.

| Area | Hasil software |
| --- | --- |
| Katalog | Admin menemukan Aktif/Nonaktif/Semua dan mengaktifkan kembali produk. RPC mengunci baris dan menghitung status dari saldo aktual; tidak mereset stok/varian/ledger/snapshot |
| Pembayaran manual | Bank/pemilik/nomor rekening/instruksi dapat diedit bersama toggle melalui satu simpan. Validasi admin/server, atomik dan kompatibel payload toggle-only |
| Pelanggan/meja | Privasi pesanan menjadi tautan/halaman nyata. Form meja reset setelah submit async; clipboard/QR gagal memberi feedback dan dapat dipulihkan |
| Rekonsiliasi | Halaman/filter/referensi/umur kasus, panduan hasil creating belum pasti, catatan/resolve/reopen beserta alasan/referensi/actor/snapshot dan seluruh histori berhalaman |
| Klasifikasi QA | Admin menandai cash/POS uji/operasional dengan histori dan request key. Midtrans sandbox tidak dapat menjadi pendapatan operasional |
| Penelusuran | Stok termasuk nonaktif, nama pelaku, filter produk/tanggal WIB dan ledger 50/halaman. Staf dicari nama/email server-side, 50/halaman |
| Daftar order | Admin/kasir memakai query/filter/pencarian server + 50/halaman. Board paid aktif memakai keyset 500/batch tanpa ceiling 10.000. Agregat laporan tetap lengkap |
| Recovery gambar | Unggahan berhasil dipakai ulang per File; create mempertahankan UUID selama form hidup. Hasil insert tidak pasti memeriksa ID yang sama; metadata berbeda meminta pemeriksaan/Edit, tanpa menulis ulang stok |

R03 memiliki batas yang disengaja: receipt unggahan/UUID hanya selama form hidup; setelah reload staf memeriksa katalog. Tidak ada transaksi lintas Storage/DB atau penghapusan file otomatis. R04 menyediakan recovery terpandu/catatan, bukan reset reservasi atau tagihan kedua pada timeout/404.

## Auth, pembayaran dan histori

Google Auth/role existing dipertahankan. Jalur baru memakai identitas server terverifikasi + pemeriksaan admin aktif dalam RPC. Default-deny profil baru dan bootstrap admin existing tidak diubah. Tidak ada migrasi password, penghapusan akun, atau permintaan login pemilik tambahan.

Midtrans tetap **sandbox**. Catatan keputusan tidak mengubah total, paid, status pengerjaan, stock_restored_at, token atau referensi gateway; tidak menjalankan refund. resolve hanya untuk review paid dengan referensi penanganan eksternal; reopen hanya paid. Histori Xendit dan jalur kompatibilitas existing tetap.

## Migration dan LSP

Target diverifikasi **LSP / ypxnafqbeoilefllmner**, ACTIVE_HEALTHY, PostgreSQL 17.6.

| Urutan | Berkas lokal | Versi server LSP | Isi |
| --- | --- | --- | --- |
| 1 | 20261214091236_dom_admin_workflows.sql | 20261214094407 | set_dom_product_active + save_dom_payment_settings, service-only dan admin aktif |
| 2 | 20261214095000_dom_case_decisions.sql | 20261214094409 | Tabel kosong keputusan + index/RLS/grants dan RPC record_dom_order_decision |

Keduanya **APPLIED**. Tanpa backfill/rename/penghapusan; backward compatible terhadap aplikasi sebelum batch. Urutan database baru tetap baseline + upgrade terdahulu, lalu dua file ini. Existing LSP tidak menjalankan ulang baseline. Rollback kode mempertahankan tambahan schema; gunakan forward fix. Tidak memerlukan env baru atau bootstrap ulang.

Pre/postflight menunjukkan digest seluruh baris identik pada **63 orders, 63 payments, 21 products dan 24 stock_movements**. Tabel keputusan masih kosong setelah migration. RLS aktif; anon tidak dapat SELECT; authenticated tidak dapat execute RPC; service_role tidak memiliki UPDATE/DELETE histori keputusan. Ini pemeriksaan perubahan saat migration, bukan pembekuan aktivitas pengguna sesudahnya.

## Hasil pengujian

- Lint dan typecheck lulus pada source yang diperiksa; build Next.js 16.5.1 lulus. **14 pengujian domain lulus**; regression mencakup upload receipt, metadata recovery dan out-of-range PostgREST selain alur existing.
- **23 HTTP smoke checks** lulus pada production server lokal, termasuk API baru tanpa sesi ditolak; maintenance gate juga lulus. Tidak membuat order live.
- `npm run test:db` lulus: upgrade histori terisi, lifecycle tanpa perubahan saldo/ledger, simpan rekening atomik/legacy compatible, role/grants, keputusan idempoten, resolve/reopen, klasifikasi cash dan penolakan sandbox menjadi operasional. Regresi order/paid/stock lama tetap lulus.
- Native PostgreSQL 17.12 + PostgREST 16.8: **15 kasus/410 koneksi worker** lulus; Auth/gateway fixture lokal. **30 pengguna × 3 putaran = 90 alur**, 927 request total (903 diukur), nol error tak terduga. Customer cash/POS/Snap settlement/expiry/cancel, replay, station dan tracking tetap konsisten. Waktu workload 10,516 detik; bukan SLA hosted.
- Restore pg_dump custom ke **database baru** lulus: **19 tabel/970 baris**; row digest, index, constraint dengan normalisasi pengelompokan boolean, policy, routine/grant dan table RLS/ACL cocok. Kedua database dipertahankan. SQL Auth/Storage berupa kontrak sintetis; tidak memulihkan layanan hosted atau byte file Storage.
- Browser Chromium pada aplikasi terisolasi: nonaktif/cari nonaktif/aktif produk; rekening satu simpan + reload; submit/reset meja; clipboard ditolak; QR gagal lalu pulih; link privasi; halaman penelusuran; klasifikasi/reopen/resolve/restore beserta histori; upload sukses + DB gagal lalu retry memakai **1 upload dan UUID create sama**. Lebar **390/1440 px**, tanpa page error/overflow pada halaman yang diuji. Konfirmasi tindakan diterima melalui fixture browser.
- Batas waktu sesi fixture diatur dua detik mendatang: `/api/auth/me` 200 sebelum lewat, lalu 401 setelah waktu berlalu; sesi dikembalikan hanya pada database sintetis. Ini bukan uji siklus refresh Google jangka panjang.

Bukti terstruktur: [native/HTTP/restore](testing/admin-workflows-20261214.json) dan [browser](testing/admin-browser-20261214.json). Run lokal menyimpan data sintetis dan log privat pada tmp yang diabaikan Git. Pengujian menemukan lalu memperbaiki penanganan halaman di luar batas dan tombol submit keputusan; hasil gagal awal tidak dicatat lulus. Formatter digunakan sebagai alat sementara; tidak menambah dependency aplikasi.

## Dokumentasi

CURRENT_STATUS.md menjadi matriks tunggal seluruh FR-01–FR-14/NFR 4.1–4.4. Matriks sebelum konsolidasi diarsipkan; KESESUAIAN_DOKUMEN, README, setup, runbook, checkpoint, backlog dan materi belajar menunjuk status terkini. Peta REMAINING_WORK memberi status akhir setiap 23 ID.

PDF addendum **v1.1, 5 halaman**, dibuat, diekstrak teksnya dan seluruh halaman dirender/diperiksa. Diagram alur dan pemetaan model melengkapi PDF SRS/SDD v1.0 yang **tetap histori dan tidak diklaim diedit**. Generator dokumentasi ada pada scripts/build-implementation-addendum.py (PyMuPDF untuk authoring, bukan dependency runtime aplikasi).

MENU_ASSET_REVIEW.csv memuat inventaris 21 menu/nama/status/URL publik saat baca. Seluruhnya NEEDS_OWNER_APPROVAL; tidak mengganti gambar atau menganggap konten sudah disahkan.

## Batas yang benar-benar tersisa

1. Kurasi foto/nama/deskripsi oleh pemilik menggunakan inventaris dan aset berizin; bukan menebak foto.
2. Drill pemulihan backup hosted lengkap Auth dan file Storage pada target terpisah yang disetujui, termasuk RPO/RTO layanan.
3. Bukti Realtime/suara/perangkat fisik/scan-cetak/Safari asli dan SLA/soak/availability hosted; fixture/load lokal tidak membuktikan area ini.
4. Variasi cancel/deny kanal provider nyata serta siklus refresh OAuth jangka panjang sesuai kemampuan kanal/provider. Tidak menjadi alasan mengaktifkan uang nyata atau meminta ulang UAT yang pemilik sudah nyatakan cukup.
5. Integrasi alarm pager hanya jika tersedia protokol/perangkat; nomor software sudah ada. Refund otomatis dan status per item tetap di luar cakupan.

Tidak ada secret/env baru yang diminta. Konfigurasi Google/Supabase/Midtrans existing dipertahankan; callback/webhook domain tetap. Tidak menghapus histori atau mengubah pembayaran menjadi uang nyata.

## Commit, push dan rilis

Implementasi: `66db2ef06b8cd1b6f9fc83456c331b1d89fe30d2` pada **main**. Commit dokumentasi menyertakan matriks/addendum/bukti tersanitasi. Hasil push, CI dan deployment dicatat terpisah setelah pengiriman; push tidak otomatis membuktikan deployment. Remote tujuan `https://github.com/Yudann/dom-social-hub`; tanpa force push.


### Verifikasi rilis selesai

Implementasi `66db2ef` dan dokumentasi `4799a5b` berhasil dipush ke **origin/main**. Remote ref cocok `4799a5b4dadd656a0154e03e81b90cb159e812ac` saat verifikasi; working tree bersih setelah dua commit tersebut.

- [GitHub Verify](https://github.com/Yudann/dom-social-hub/actions/runs/49259705968): **SUCCESS** pada source `4799a5b`.
- [GitHub native concurrency/mixed load Windows](https://github.com/Yudann/dom-social-hub/actions/runs/49259705996): **SUCCESS** pada source yang sama; test lokal dan CI tetap dibedakan.
- Vercel deployment `dpl_BgtgV1R21c9yxfqcuteNbYEPa6Ws`: **READY / production**, source commit penuh cocok `4799a5b4dadd656a0154e03e81b90cb159e812ac`; alias mencakup **https://dom-social.webuildy.id**.
- **23 HTTP authorization/input smoke checks produksi PASS** termasuk API keputusan/reaktivasi tanpa sesi ditolak; tidak membuat order. GET `/api/health`, `/menu`, `/account/privacy` semuanya **200**.
- Tidak menggunakan sesi admin pemilik pada verifikasi batch ini, sehingga tidak mengklaim Google OAuth/admin UI live diobservasi ulang oleh agen. Bukti browser baru memakai target terisolasi yang dijelaskan di atas.

Commit catatan rilis sesudah `4799a5b` hanya memperbarui dokumentasi/bukti; kode, migration dan pengujian identik dengan implementasi yang diverifikasi. Hasil rilis ini bukan aktivasi pembayaran uang nyata. Bukti ringkas ada di [release-20261214.json](testing/release-20261214.json).
