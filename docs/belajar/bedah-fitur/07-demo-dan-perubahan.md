# 07 Panduan demonstrasi dan menjawab perubahan fitur

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../../SETUP.md), [addendum](../../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../../KESESUAIAN_DOKUMEN.md).

## Latihan menunjukkan UI

Gunakan dokumen SDD dan aplikasi secara berdampingan. Pilih satu layar dan sebutkan URL, entry page, komponen, handler dan sumber data. Beri penjelasan sesuai kontrol yang sudah berfungsi.

| Permintaan dosen                   | Tempat yang dibuka                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| Mana layar menu digital?           | /menu, menu/page.tsx dan CustomerMenuPage                                      |
| Mana home pada gambar greeting?    | / dan komponen customer/Menu                                                   |
| Mana saat tombol tambah ditekan?   | Handler add pada kartu/detail dan src/stores/cart.tsx                          |
| Mana data checkout disimpan?       | CheckoutPage.submit, createOrder, POST /api/orders dan create_order_with_items |
| Mana pesanan dibagi Kitchen/Bar?   | OperationsBoard.stationItems dan isBeverage                                    |
| Mana status pelanggan bergerak?    | OrderTrackingClient, statusSteps dan callback Realtime                         |
| Mana tombol toggle bayar disimpan? | PaymentSettingsClient.save, API admin settings dan save_payment_choices        |
| Mana filter transaksi tanggal?     | /cashier/orders, query from/to dan getOrders                                   |
| Mana struk?                        | ReceiptCard dan pemakaiannya di halaman terkait                                |

[Peta lengkap SDD ke URL/file](../../KESESUAIAN_DOKUMEN.md)

## Skenario demo satu order

1. Siapkan akun staf, produk stok cukup, station dan opsi pembayaran aktif pada environment latihan.
2. Buka QR meja dan tunjukkan parameter table pada URL.
3. Tambahkan satu makanan dan satu minuman. Ubah jumlah pada cart.
4. Isi checkout. Jelaskan nama/telepon perangkat dan nomor meja.
5. Buat order sekali, lalu catat UUID serta nomor order dari hasil.
6. Buka daftar kasir dan board operasional. Tunjukkan item yang sesuai station dan status bersama.
7. Konfirmasi pembayaran dengan jalur uji yang dipilih. Bila gateway sandbox, tunggu verifikasi server.
8. Perbarui status dan lihat perubahan pada detail pelanggan.
9. Tampilkan struk, lalu tunjukkan order pada laporan/dashboard beserta batas rumus yang dijelaskan bab admin.

## Jika diminta mengembangkan fitur

| Permintaan                                            | Titik perubahan yang perlu dirancang                                                   |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Tambah atribut produk                                 | Migration products, types/product, ProductForm, payload service, kartu/detail          |
| Tambah catatan order                                  | Migration orders, tipe payload, CheckoutPage, API pemetaan, RPC dan tampilan order     |
| Filter baru pada menu                                 | State/filter UI CustomerMenuPage dan comparator/predicate                              |
| Ubah kebijakan order hanya masuk antrean setelah paid | Query/visibleOrders board, refresh saat paid berubah, kebijakan order kasir/customer   |
| Status pengerjaan per item                            | Entitas status item/ticket, RPC/transisi, API, board dan agregasi status order         |
| Filter tanggal Reports                                | State/query URL, penerusan parameter ke getOrders dan tampilan hasil                   |
| Simpan telepon terpusat                               | Schema, persetujuan kebutuhan data, payload/validasi server, RPC dan pembacaan berizin |
| Kelola akun staf                                      | Schema autentikasi, API berizin, UI akun dan pengelolaan role, verifikasi sesi         |

Tabel tersebut menjelaskan lingkup perubahan jika diminta, bukan daftar fitur yang sudah tersedia.

## Jawaban contoh

**Pertanyaan.** Pada SDD ada Kelola Pengguna. Mana halamannya?

**Jawaban.** Rancangan itu ada pada SDD, tetapi route /admin/users belum tersedia dalam implementasi saat ini. Role sudah dipakai pada login dan pemeriksaan akses. UI pengelolaan pengguna masih memerlukan pengembangan.

**Pertanyaan.** Ini arsitekturnya seperti apa kalau satu fitur ditelusuri?

**Jawaban.** Pada checkout, komponen client memanggil service yang mengirim request ke Route Handler Next.js. Handler memvalidasi dan memakai RPC PostgreSQL untuk transaksi. Pada katalog, sebagian service menggunakan Supabase Data API langsung. Pembayaran menambahkan komunikasi server dengan Xendit.

**Pertanyaan.** Cara memastikan penjelasan sesuai repo?

**Jawaban.** Tunjukkan pemanggil dan fungsi yang dipanggil. Lihat query atau RPC, kemudian cocokkan dengan constraint dan data yang tampil. Nama fungsi di dokumen harus dibandingkan dengan kode aktual.

## Pertanyaan pemeriksaan mandiri

- Apa yang tersimpan lokal dan apa yang tersimpan di PostgreSQL?
- Kapan stok dikurangi dan kapan payment_status berubah?
- Apakah UI yang dilihat benar-benar memiliki handler untuk semua input pada dokumen?
- Apa yang berubah pada database jika langkah gateway gagal sesudah order dibuat?
- Apakah setiap aksi mempunyai pemeriksaan hak yang sama, atau jalurnya berbeda?
- Dapatkah saya menunjukkan bagian yang belum sesuai tanpa menyebutnya sudah selesai?

Jawaban rinci mengikuti bab fitur terkait. Untuk dasar bahasa, SQL dan latihan umum, gunakan [materi dasar](../README.md).
