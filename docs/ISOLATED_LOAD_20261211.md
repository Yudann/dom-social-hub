# Pengujian konkurensi dan load terisolasi — 11 Desember 2026 WIB

Pembaruan repository 14 Desember 2026: commit pengujian dan checkpoint sudah masuk **main** pada `3afcc1c`. CI main [native/load](https://github.com/Yudann/dom-social-hub/actions/runs/48996662240) dan [Verify](https://github.com/Yudann/dom-social-hub/actions/runs/48996662348) SUCCESS. Keterangan belum menggabungkan branch pada bagian checkpoint 12 Desember adalah histori sebelum instruksi merge pemilik; metode dan hasil pengujian tetap sama.

Target adalah PostgreSQL native lokal dan salinan aplikasi, **bukan LSP atau domain produksi**. Tidak ada migration/pembayaran/order yang dikirim ke produksi. Seluruh data fixture sintetis dan cluster tiap percobaan dipertahankan setelah stop; tidak ada penghapusan database/histori.

## Checkpoint repository dan CI — 12 Desember 2026

Harness, workflow dan bukti lokal sudah di-commit sebagai `764c020443e2265e5374ab0ad77d13701996094f`, di-push ke `origin/codex/isolated-concurrency-load`. [Native concurrency/mixed load Windows](https://github.com/Yudann/dom-social-hub/actions/runs/48678162707) dan [Verify](https://github.com/Yudann/dom-social-hub/actions/runs/48678162555) berstatus **SUCCESS** untuk commit yang sama. Workflow Windows menggunakan konfigurasi 30 user × 3 putaran; hasil lokal 30 user × 10 putaran di bawah merupakan run terpisah. Artifact CI bernama `isolated-load-summary` hanya berisi summary tersanitasi, dengan retensi tujuh hari.

Pembaruan checkpoint ini hanya dokumentasi; tidak mengulang load, menerapkan migration, menggabungkan branch ke main atau merilis aplikasi produksi.

## Hasil akhir lokal

Run `20261210T235557Z-f4ac2be9` (ID memakai UTC, pelaksanaan 11 Desember WIB) **PASS**. Kode aplikasi `91402a55de7861d2f7695955e1563475eb8db058`, tanpa perubahan source aplikasi/migration/dependency; harness baru masih working tree saat diuji, hash berkas dicatat. [Summary tersanitasi](testing/isolated-load-20261211.json) menyimpan hasil dan hash source/harness/migration.

- 15 case native, total 410 koneksi worker; setiap case memakai 20/30 backend berbeda. Delapan case mengamati **30 sesi menunggu lock** sebelum gate dilepas.
- 30 virtual users × 10 putaran = **300 alur**; 3.008 request total, terdiri dari 8 warm-up dan **3.000 request terukur**, selama **32,973 detik**, sekitar **90,98 request/detik**. Ini closed-loop test singkat, bukan soak test berkepanjangan.
- Semua alur selesai tanpa error tak terduga: **180 completed/paid**, **120 cancelled** sesuai 60 expiry + 60 cancel manual.
- Nol stok negatif, payment ganda, order parsial, selisih ledger, selisih total item/order atau payment/order. Dua produk HTTP masing-masing berakhir 99.820 dari 100.000, sesuai 180 order yang memakai stok.
- 120 pembuatan Snap fixture, 540 GET status fixture, 660 request gateway yang dipetakan lokal; tidak ada transaksi provider sungguhan. Seluruh order online workload ditandai uji. Tidak ada upaya keluar jaringan dari aplikasi; dua probe fetch/socket negatif sengaja ditolak.
- Fixture mencatat nol error layanan dan nol client disconnect selama load. Semua proses/cluster milik runner dihentikan; data sintetis tetap disimpan.

| Operasi HTTP | Jumlah | p95 lokal | Maksimum lokal |
| --- | ---: | ---: | ---: |
| Checkout customer | 240 | 1.023,22 ms | 1.599,66 ms |
| Checkout POS | 60 | 1.493,02 ms | 1.656,01 ms |
| Pembayaran tunai | 120 | 655,04 ms | 857,24 ms |
| Pembuatan token fixture | 120 | 441,49 ms | 522,98 ms |
| Webhook dengan verifikasi provider fixture | 120 | 298,99 ms | 482,65 ms |
| Render laporan admin | 60 | 1.072,01 ms | 1.337,48 ms |
| Render daftar kasir | 60 | 1.005,35 ms | 1.014,39 ms |
| Pembacaan menu | 300 | 334,99 ms | 449,52 ms |

Durasi **alur lengkap** p50 2.689,87 ms, p95 5.226,37 ms, maksimum 6.747,50 ms. Ini perjalanan dengan beberapa request berurutan, bukan response satu endpoint checkout. Angka lokal tidak dipakai untuk mengklaim SLA produksi/provider lulus.

## Topologi dan batas pembuktian

PostgreSQL 17.12 → PostgREST 16.8 (pool 40) → proxy loopback dengan fixture Auth dan gateway → build Next.js 16.5.1 terpisah → 30 HTTP virtual users. PostgreSQL major sama dengan target LSP, tetapi patch/runtime/mesin berbeda. Semua migration aplikasi yang relevan dimuat tanpa mengganti row lock atau constraint. Schema Auth/Storage minimal adalah kontrak fixture, bukan layanan Supabase lengkap; publication/Realtime tidak diklaim diuji.

Salinan aplikasi hanya menerima source yang dilacak Git, tidak menyalin .env.local atau kredensial deployment. Semua key dan identitas baru bersifat sintetis. Network guard Node menolak socket/fetch keluar loopback dan memetakan dua origin Midtrans sandbox hanya pada proses uji ke fixture lokal. Dua self-probe negatif harus ditolak sebelum load. Fixture gateway memeriksa authorization, memberi status authoritative dan menolak pembuatan referensi yang sama dua kali. Ini **bukan** pengujian kapasitas/latensi layanan Midtrans sandbox, Google OAuth, Vercel atau Supabase hosted.

## Konkurensi native

Setiap case memakai koneksi PostgreSQL terpisah dengan PID backend berbeda; barrier memulai pekerjaan bersamaan. Case bertanda lock gate menahan lock sampai pg_stat_activity benar-benar menunjukkan sesi lain menunggu, lalu melepasnya. Waktu tunggu yang sengaja ditambahkan bukan benchmark response time.

| Kasus | Klien | Invariant |
| --- | ---: | --- |
| Stok 5, diulang pada 3 produk baru | 30 per putaran | Tepat 5 order sukses dan 25 ditolak; saldo 0 |
| Dua varian berbagi stok dasar 5 | 30 | Total sukses tetap 5, tidak menjadi 5 per varian |
| Request key/payload/perangkat sama | 30 | Satu order, satu pengurangan stok |
| Request key sama, dua fingerprint | 30 | Satu payload menang; 15 replay diterima, 15 konflik ditolak |
| Dua produk dengan urutan cart terbalik | 30 | Seluruh order valid; tidak deadlock/oversell |
| Multi-item dengan satu stok kosong | 20 | Semua gagal atomik; saldo item lain tidak berubah |
| Pager aktif sama | 20 | Satu order; 19 konflik unique, stok sekali |
| Reservasi Snap sama | 30 | Satu reservasi baru; lainnya memakai referensi sama |
| Settlement melawan expiry/replay | 30 | Paid terminal; release maksimal sekali; late-paid ditandai review |
| Replay setelah paid terlebih dahulu | 30 | Paid tetap paid, stok tidak dikembalikan |
| Replay setelah expiry terlebih dahulu | 30 | Paid terlambat dipertahankan, cancelled/review, stok pulih sekali |
| Konfirmasi tunai sama | 20 | Satu konfirmasi; nominal/pelaku tersimpan |
| Penyesuaian negatif stok 5 | 20 | Lima perubahan sah; 15 ditolak oleh constraint; saldo 0 |

Tabel memuat 15 eksekusi case (stok dasar diulang tiga kali), total 410 koneksi worker per suite. Penolakan bisnis yang disengaja tidak dihitung sebagai error tak terduga. Pada PostgreSQL native, check constraint nonnegative mengembalikan SQLSTATE 23514; pemeriksaan tidak bergantung pada teks trigger PGlite.

## Alur campuran HTTP

Lima pola diulang oleh 30 closed-loop virtual users: customer cash, POS cash, online settlement, online expiry, dan customer cash dibatalkan. Semua menggunakan route Next.js asli. Rangkaian mencakup:

- Produk + varian, total dari server meskipun client mengirim harga/total 1 dan paid.
- Idempotensi checkout, pager POS, uang diterima dan konfirmasi ganda ditolak.
- Token Snap dipakai kembali, signed webhook berulang, GET status authoritative sebelum/sesudah webhook.
- Perubahan pending → processing → ready → completed memakai aktor Kitchen/Bar/kasir.
- Histori/tracking pemilik, perangkat lain mendapat hasil kosong, pembacaan menu.
- Render halaman laporan admin dan daftar kasir memakai sesi fixture yang diverifikasi aplikasi.
- Saldo dua produk HTTP disamakan kembali dengan jumlah order yang benar-benar completed; expiry/cancel memulihkan sekali.

HTTP clients bukan browser rendering. Customer memiliki cookie perangkat independen; empat aktor staf fixture dipakai bersama. Pengiriman cookie Secure melalui loopback HTTP disengaja oleh harness, bukan bukti perilaku cookie browser atau OAuth. Angka checkout adalah response endpoint, bukan total perjalanan multi-langkah.

## Percobaan pengembangan yang dipertahankan

Percobaan awal memperbaiki plumbing harness: libpq Windows pada PATH proses, format alamat inet /32, NODE_OPTIONS dengan path forward slash, dan pembandingan SQLSTATE constraint. Run HTTP awal mengalami connection reset pada lingkungan fixture; backlog proxy ditambah dan client diarahkan langsung ke IPv4 loopback agar tidak terkena fallback IPv6 localhost. Tidak ada constraint aplikasi yang dilonggarkan, retry penulisan diam-diam atau data yang dihapus untuk mendapatkan hasil lulus. Reset koneksi keep-alive saat proses uji dihentikan dicatat terpisah dari error selama load.

## Reproduksi dan artefak

Lihat [tests/isolated/README.md](../tests/isolated/README.md). Python driver test dipin, runtime portabel memiliki checksum, dan workflow `isolated-load.yml` menjalankan suite pada runner Windows. Artifact CI hanya summary tersanitasi; konfigurasi/token/database/log privat tidak diunggah.

Hasil, metrik dan hash source/harness/migration dicatat pada summary JSON. Dataset penuh serta percobaan gagal berada pada tmp/isolated-runs yang diabaikan Git. Pengukuran lokal tidak menggantikan soak test berkelanjutan, fixed arrival-rate test, latensi provider/Realtime, UI browser atau kapasitas produksi.
