# 03 Kasir, POS dan daftar pesanan

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../../SETUP.md), [addendum](../../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../../KESESUAIAN_DOKUMEN.md).

## Peta tampilan

| URL                       | File dan peran                                                                                                                                                               |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| /cashier                  | [Halaman awal](../../../src/app/cashier/page.tsx)                                                                                                                            |
| /cashier/billing          | [Page](../../../src/app/cashier/billing/page.tsx) mengambil getProductsGrouped, lalu [BillingClient](../../../src/app/cashier/billing/BillingClient.tsx) menangani interaksi |
| /cashier/payment?order=ID | [PaymentClient](../../../src/app/cashier/payment/PaymentClient.tsx) memproses pilihan bayar                                                                                  |
| /cashier/orders           | [Page](../../../src/app/cashier/orders/page.tsx) dan [OrdersList](../../../src/app/cashier/orders/OrdersList.tsx)                                                            |
| Notifikasi area kasir     | [CashierOrderNotifications](../../../src/components/cashier/CashierOrderNotifications.tsx)                                                                                   |

## POS membuat pesanan

BillingClient menyediakan pencarian produk, keranjang kasir, nama dan nomor meja. State POS memakai [cashier-cart](../../../src/stores/cashier-cart.tsx). Komponen submit memanggil createOrder dengan source cashier dan payment_method pending, serta nama pengganti Walk In Customer ketika nama kosong.

Hasil sukses mengosongkan keranjang kasir dan mengarahkan ke /cashier/payment?order=UUID. Stok dipotong pada RPC pembuatan order yang juga dipakai checkout pelanggan. Selanjutnya kasir memilih cara pembayaran untuk order yang sudah ada.

Kontrol menu memakai sticky pada bagian header/pencarian. Tampilan ini dapat ditunjukkan sambil membuka JSX BillingClient jika dosen meminta lokasi implementasi layout.

## Pembayaran kasir

PaymentClient.pay memanggil confirmPayment untuk metode manual, kemudian menuju halaman hasil sesuai alur. Service mengirim request ke API manual-confirm. Endpoint memeriksa sesi cashier/admin, metode dan data order, lalu memakai RPC confirm_manual_payment.

Untuk jalur online, XenditCheckoutButton membantu membuka pembayaran order melalui gateway. Metode tersedia dibaca dari pengaturan pembayaran. [Service order](../../../src/services/order.service.ts) · [API manual](../../../src/app/api/payments/manual-confirm/route.ts) · [Tombol online](../../../src/components/payment/XenditCheckoutButton.tsx)

## Filter daftar order

Page /cashier/orders membaca query from, to, source dan method, lalu meneruskannya ke getOrders. Service menambahkan filter database dan mengambil detail order serta relasi produk. Batas waktu query mengikuti WIB. Parameter to dipakai sebagai batas eksklusif di service, sehingga baca pembentukan query URL di OrdersList untuk memahami rentang yang dipilih UI.

Ringkasan pendapatan pada page dihitung dari hasil terfilter dengan payment_status paid. paidCount adalah jumlah order terbayar dalam hasil itu. Ini berbeda dari aturan revenue dashboard admin yang dibahas pada bab admin.

OrdersList membuat channel orders. Callback perubahan meminta refresh sehingga server page memperoleh hasil query yang baru. Filter yang berada pada URL membantu mempertahankan konteks tampilan selama refresh.

## Notifikasi dan daftar adalah dua komponen

CashierOrderNotifications mendengarkan order pelanggan baru dan mengelola popover/suara. OrdersList memperbarui daftar. Adanya notifikasi tidak dengan sendirinya membuktikan daftar akan refresh, karena listener serta aksi UI-nya berbeda. Subscription dilepas saat komponen dibongkar.

## Tanya jawab fitur

**Apakah transaksi POS sama dengan checkout customer?** Keduanya memakai createOrder dan RPC order yang sama, dengan source serta guard yang berbeda.

**Apakah fitur pager sudah ada?** Input pager dan integrasi pager fisik yang dirancang SDD belum ditemukan pada implementasi yang dipelajari.

**Bagaimana mengubah isi filter?** Mulai dari kontrol OrdersList, query URL page, lalu filter getOrders agar UI dan query database konsisten.

**Di mana membuktikan perubahan order masuk tanpa refresh manual?** Tunjukkan subscription pada OrdersList dan refresh di callback, lalu demonstrasikan memakai dua browser.
