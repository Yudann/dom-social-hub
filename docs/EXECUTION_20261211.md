# Pelaksanaan lanjutan — 11 Desember 2026 WIB

Baseline `847c06c`, repository Yudann/dom-social-hub, Supabase LSP `ypxnafqbeoilefllmner`. Branch kerja `codex/operational-acceptance`. Sandbox tetap wajib, akun serta histori dipertahankan. Dokumen ini adalah checkpoint berjalan; status tidak mengklaim seluruh SRS selesai.

## Tahapan dan kriteria keluar

| Tahap | Cakupan | Kriteria keluar | Status |
| --- | --- | --- | --- |
| 0 | Bukti aktual, kasus uji, penandaan QA | Bukti lama/baru dibedakan; hanya ID QA terverifikasi ditandai | SELESAI: marker/ACL/hash live diverifikasi |
| 1 | Role dan pencabutan akses | Empat role, API, sesi dan RLS diuji | OWNER-REPORTED produksi untuk akses role/nonaktif; expiry/subscription pending |
| 2 | Katalog, varian, gambar, stok, meja | CRUD/penolakan/error melalui Google session nyata | OWNER-REPORTED tambah/edit/upload/varian; stok/meja/error lengkap pending |
| 3 | POS/tunai/manual/pager | Nominal, kembalian, snapshot, stok dan pelaku cocok | UAT PENDING |
| 4 | Kitchen/Bar | Paid-only, station, urutan, koordinasi campuran | DB + UI fixture PASS; koordinasi staf nyata pending |
| 5 | Realtime/suara/reconnect | Multi-sesi, pencabutan akses, reconnect dan event duplikat | Guest subset PASS sebelumnya; staf pending |
| 6 | Snap failure dan rekonsiliasi | Cancel/deny/retry/unknown dan urutan callback dibuktikan | BCA/QRIS/expiry/replay PASS sebelumnya; tambahan pending |
| 7 | Laporan lengkap dan scope QA | >10.000 order, agregat penuh, detail paginasi, periode WIB | DB >10.000 + RPC LIVE + UI fixture PASS; UI Google agen belum diamati |
| 8 | NFR | Pengukuran multi-koneksi/load/browser | PENDING lingkungan terisolasi |
| 9 | Restore | Pemulihan diuji pada target terisolasi | PENDING akses/target backup |
| 10 | Regresi/dokumentasi/Git | Checks lulus, bukti tercatat, commit/push terverifikasi | PENDING |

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

## Kebutuhan eksternal

Login penguji telah dinyatakan siap; lingkungan UAT sedang dicocokkan. Host belum menyediakan docker/psql pada PATH ketika diperiksa, sehingga contention dan restore nyata tidak dinyatakan lulus. Tidak membuat project/branch layanan berbayar tanpa otorisasi biaya. Availability memerlukan periode observasi, bukan hasil satu kali health check.
