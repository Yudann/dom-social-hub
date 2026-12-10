# Bedah fitur aplikasi Dom Social Hub

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../../SETUP.md), [addendum](../../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../../KESESUAIAN_DOKUMEN.md).

Materi ini mengikuti implementasi Dom dari UI hingga data. Gunakan bersama [materi dasar](../README.md) dan [peta perbedaan SRS/SDD](../../KESESUAIAN_DOKUMEN.md).

## Urutan belajar

| Bab                                                        | Fitur yang dibedah                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------- |
| [01 Pelanggan](01-pelanggan.md)                            | Home, menu, filter, detail, keranjang, profil dan QR meja        |
| [02 Checkout dan order](02-checkout-order.md)              | Validasi, RPC, harga, stok dan perpindahan halaman               |
| [03 Kasir](03-kasir.md)                                    | POS, metode bayar, filter daftar order dan notifikasi            |
| [04 Kitchen, Bar dan tracking](04-operasional-tracking.md) | Stasiun, transisi status, Realtime, riwayat dan struk            |
| [05 Admin](05-admin.md)                                    | CRUD katalog, gambar, stok, meja, dashboard dan laporan          |
| [06 Pembayaran](06-pembayaran.md)                          | Pengaturan universal, manual, Xendit, webhook dan return         |
| [07 Demonstrasi dan perubahan](07-demo-dan-perubahan.md)   | Peta pertanyaan dosen, langkah membuka kode dan lokasi perubahan |

Setiap bab memuat tujuan pengguna, URL, lokasi fungsi, data yang dibaca atau ditulis, urutan proses, batas implementasi dan pertanyaan latihan. Nama fungsi mengikuti source code yang diperiksa pada 8 Desember 2026. Angka pada skenario adalah contoh.

## Cara membaca sambil membuka project

1. Buka URL fiturnya.
2. Buka entry page yang ditautkan.
3. Ikuti komponen dan handler tombol.
4. Buka service atau API yang dipanggil.
5. Cari tabel atau RPC pada query.
6. Cocokkan perubahan UI dengan response atau event.

Untuk pembuatan tabel, pelajari [dasar SQL](../04-database-sql.md). Untuk sesi dan guard, baca [login dan keamanan](../07-login-keamanan.md). Pada UI katalog yang mengakses Supabase langsung, jelaskan jalur aktual tersebut saat menelusuri fitur.
