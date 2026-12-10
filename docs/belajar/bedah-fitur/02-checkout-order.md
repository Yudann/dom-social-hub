# 02 Checkout dan pembentukan transaksi

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../../SETUP.md), [addendum](../../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../../KESESUAIAN_DOKUMEN.md).

## URL, fungsi dan data

| Bagian                  | File                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------- |
| /checkout               | [Entry page](../../../src/app/checkout/page.tsx)                                   |
| Form dan submit         | [CheckoutPage](../../../src/components/customer/CheckoutPage.tsx)                  |
| Request createOrder     | [order.service.ts](../../../src/services/order.service.ts)                         |
| POST /api/orders        | [Order route](../../../src/app/api/orders/route.ts)                                |
| create_order_with_items | [Migration Xendit](../../../supabase/migrations/20261029143000_xendit_gateway.sql) |
| Tipe payload/hasil      | [types/order.ts](../../../src/types/order.ts)                                      |

Contoh, meja 4 memesan dua minuman seharga Rp28.000. Stok awal 10. Sesudah order berhasil, saldo produk menjadi 8 dan total resmi Rp56.000.

## Urutan submit customer

CheckoutPage.submit mencegah submit HTML biasa, mengambil nama/telepon, memastikan nama dan item ada, lalu memeriksa format telepon opsional. State loading serta error memberi umpan balik selama request.

createOrder menerima source customer, customer_name, payment_method, table_number dan items. Service mengirim JSON ke POST /api/orders, membaca hasil, lalu melempar Error jika response.ok bernilai false.

Setelah API order berhasil, UI menyimpan profil, mengingat UUID melalui rememberCustomerOrder, dan mengosongkan keranjang. Bayar di kasir mengarah ke /payment/[id]. Jika memilih xendit, UI mencoba membuat sesi melalui POST /api/payments/xendit/checkout. Jika sesi tersedia, window.location.assign membuka redirectUrl. Jika langkah gateway gagal, pengguna diarahkan ke /payment/[id]?checkout=retry.

Artinya, keranjang dikosongkan sesudah order sukses meskipun sesi pembayaran online belum berhasil dibuka. Order yang sudah tercipta dipakai untuk alur pembayaran lanjutan.

## Pemeriksaan API

Route memeriksa bentuk JSON, source customer/cashier, metode, jumlah baris item, UUID produk, integer quantity dan panjang nama. Customer hanya memilih cash atau xendit yang aktif bagi pelanggan. Sumber cashier memerlukan sesi cashier/admin. Ada pengecualian draft kosong untuk admin pada kondisi tertentu yang dibaca langsung pada isAdminDraft.

Tipe CreateOrderPayload memiliki price pada item, tetapi route memetakan rincian hanya ke product_id dan quantity untuk RPC. Harga serta total berasal dari database.

## Transaksi PostgreSQL

RPC membaca produk dan mengunci baris dengan FOR UPDATE, memeriksa ketersediaan, stok serta harga, lalu menghitung total. Fungsi menulis orders, order_items dan payments, serta mengurangi products.stock.

order_items.price menyimpan harga satuan transaksi. quantity dan subtotal merekam rincian. orders menyimpan nomor, nama, meja, sumber, status dan total. payments menyimpan keadaan pembayaran yang terkait order.

Exception dalam fungsi membatalkan perubahan transaksi SQL itu. Request eksternal Xendit berjalan pada tahap terpisah. API mengembalikan 201 pada pembuatan sukses, dan UI memakai UUID dari hasil.

## Penghapusan order

DELETE /api/orders/[id] memakai guard dan memanggil delete_pending_order. Fungsi database memeriksa kondisi order/payment sebelum menghapus dan memulihkan stok sesuai pembatasan. Jangan menyimpulkan bahwa semua pembatalan atau kedaluwarsa otomatis memulihkan stok. [Delete route](../../../src/app/api/orders/%5Bid%5D/route.ts)

## Tanya jawab fitur

**Mengapa validasi ada di UI dan API?** UI membantu pengguna mengisi form, sedangkan API memeriksa request yang benar-benar masuk. Request dapat dikirim lewat jalur selain UI.

**Bagaimana dua pelanggan berebut stok terakhir?** Lock produk dan pemeriksaan saldo dalam transaksi mengatur penulisan bersamaan.

**Di mana menambah kolom catatan pesanan?** Telusuri migration orders, tipe payload/order, input CheckoutPage, pemetaan API dan parameter/penulisan RPC. Setelah itu baca kembali di halaman detail.

**Mengapa nama yang sama tidak menggabungkan histori?** rememberCustomerOrder menyimpan daftar UUID pada browser. Nama bukan kunci daftar histori perangkat.
