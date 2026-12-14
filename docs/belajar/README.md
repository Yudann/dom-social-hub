# Belajar Dom Social Hub

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

Materi untuk anggota kelompok yang ingin memahami database, kode, tampilan, dan arsitektur Dom Social Hub. Mulai dari nomor 01 dan gunakan kode repo sebagai bahan praktik.

## Bedah aplikasi yang dibangun

Untuk mempelajari setiap fitur Dom dari URL, komponen, fungsi, sampai database, baca [Bedah fitur Dom Social Hub](bedah-fitur/README.md). Bagian ini membahas perilaku aplikasi dan pertanyaan demonstrasi secara khusus.

## Urutan membaca

| Materi                                                       | Yang dikuasai setelah membaca                                    |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| [01 Dasar aplikasi dan peta kode](01-dasar-dan-peta-kode.md) | Menemukan halaman, komponen, service, API dan SQL.               |
| [02 JavaScript dasar](02-javascript.md)                      | Membaca variabel, object, array, fungsi dan async/await.         |
| [03 TypeScript](03-typescript.md)                            | Memahami type, interface, union, optional dan pemeriksaan input. |
| [04 Database dan SQL](04-database-sql.md)                    | Merancang tabel, PK/FK, CRUD, JOIN, transaksi dan migration.     |
| [05 React dan Next.js](05-react-nextjs.md)                   | Props, state, effect, route dan hubungan UI dengan data.         |
| [06 Telusuri checkout](06-alur-checkout.md)                  | Mengikuti satu klik sampai transaksi PostgreSQL.                 |
| [07 Login dan izin akses](07-login-keamanan.md)              | Membedakan identitas, sesi, role dan RLS.                        |
| [08 Pembayaran dan Realtime](08-payment-realtime.md)         | Menjelaskan Xendit, webhook dan pembaruan status.                |
| [09 Arsitektur dan deployment](09-arsitektur-deployment.md)  | Menggambar sistem dan menjelaskan komunikasi komponennya.        |
| [10 Latihan dan jawaban](10-latihan-ujian.md)                | Berlatih SQL, membaca kode dan menjawab pertanyaan dosen.        |

## Cara memakai materi

1. Baca tujuan dan contoh pada satu bab.
2. Buka file asli yang ditautkan. Cari fungsi yang disebut dengan pencarian editor.
3. Jelaskan kembali alurnya ke satu anggota kelompok.
4. Kerjakan latihan sebelum membaca jawaban pada bab 10.
5. Untuk demo, mulai dengan meja, menu, checkout, status, pembayaran, lalu tampilan staf.

Contoh SQL latihan memakai schema latihan_dom dan data dummy. Potongan berlabel “contoh belajar” menerangkan konsep. Potongan berlabel “kode asli” diambil dari repo saat materi disusun. Materi disusun pada 8 Desember 2026. Sesuaikan jika implementasi berubah.

## Dokumen pendamping

- [Setup project](../SETUP.md)
- [Perbedaan SRS/SDD dengan implementasi dan peta UI](../KESESUAIAN_DOKUMEN.md)
- [SRS versi 1.0](../SRS_DomSocialHub_v1.0.pdf)
- [SDD versi 1.0](../SDD_DomSocialHub_v1.0.pdf)

Untuk persiapan singkat, prioritaskan bab 01, 04 dan 06. Lanjutkan bab 07 dan 08 untuk pertanyaan autentikasi serta pembayaran.


## Pembaruan implementasi 14 Desember 2026

Status yang berlaku ada pada [CURRENT_STATUS.md](../CURRENT_STATUS.md). Reaktivasi produk, informasi rekening satu simpan, halaman privasi, histori stok/pengguna/order/rekonsiliasi berhalaman dan keputusan admin kini mempunyai jalur software. Catatan keputusan tidak memindahkan dana atau mengubah stok; Midtrans tetap sandbox. Panduan operasional dan batas bukti ada pada [OPERATIONS_RUNBOOK.md](../OPERATIONS_RUNBOOK.md) dan [EXECUTION_20261214.md](../EXECUTION_20261214.md). Jangan membaca status pending historis sebagai hasil terkini.
