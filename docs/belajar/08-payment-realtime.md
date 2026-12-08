# 08 Pembayaran Xendit dan pembaruan Realtime

## Tujuan

Bisa membedakan pilihan pembayaran, callback browser, webhook, dan event database.

## Dua status yang berbeda

orders.status menyimpan tahap pengerjaan seperti pending, processing, ready dan completed. payment_status menyimpan keadaan pembayaran. Makanan dapat belum selesai walaupun uang sudah diterima. Order selesai secara operasional tidak otomatis membuktikan pembayaran valid.

## Alur pembayaran online

1. Customer memilih Bayar sekarang pada checkout.
2. Backend membuat Xendit Payment Session dengan referensi dan jumlah order.
3. Customer diarahkan ke payment_link_url.
4. Xendit mengirim event Payment Session ke webhook aplikasi.
5. Route memverifikasi token callback, mengambil sesi dari API Xendit, lalu mencocokkan referensi, ID, jumlah dan status.
6. RPC apply_xendit_payment_status memperbarui data yang sesuai.
7. Browser yang kembali menampilkan kondisi verifikasi atau status terbaru.

[Checkout gateway](../../src/app/api/payments/xendit/checkout/route.ts) · [Xendit helper](../../src/lib/xendit.ts) · [Notification](../../src/app/api/payments/xendit/notification/route.ts) · [RPC payment](../../supabase/migrations/20261029143000_xendit_gateway.sql)

Browser return membantu navigasi pelanggan. Webhook adalah request dari layanan eksternal ke server. Parameter sukses pada browser tidak cukup untuk menetapkan paid. Notifikasi dapat datang sebelum atau sesudah pelanggan kembali, sehingga UI menyediakan tahap verifikasi.

Callback token diperiksa dari header x-callback-token. Kredensial XENDIT_SECRET_KEY dan XENDIT_WEBHOOK_TOKEN berasal dari environment server. Integrasi memakai Payment Session PAY dengan mode PAYMENT_LINK. Provider Midtrans/Snap pada PDF lama perlu disesuaikan.

## Pembayaran manual dan pengaturan

Bayar di kasir melanjutkan pencatatan pembayaran melalui cashier/admin. API manual-confirm memeriksa sesi dan metode, lalu memakai confirm_manual_payment. Admin mengatur pilihan pelanggan dan metode kasir pada /admin/payments. Simpan universal memakai RPC save_payment_choices. [Manual payment](../../src/app/api/payments/manual-confirm/route.ts) · [Pengaturan UI](../../src/components/admin/PaymentSettingsClient.tsx)

## Subscription Realtime

Pada OrderTrackingClient, browser membuat channel, mendaftarkan postgres_changes untuk UPDATE orders dengan filter ID order, lalu subscribe. Callback memasukkan payload.new ke state. React merender timeline lagi. Cleanup melepas channel saat komponen tidak dipakai.

[Tracking client](../../src/components/customer/OrderTrackingClient.tsx) · [Publication orders](../../supabase/migrations/003_cashier_realtime.sql)

Daftar kasir dan OperationsBoard memakai subscription untuk menyegarkan tampilan saat orders berubah. Notifikasi order baru kasir memakai komponen tersendiri. Ketiganya mempunyai tujuan tampilan berbeda. [OrdersList](../../src/app/cashier/orders/OrdersList.tsx) · [Notifications](../../src/components/cashier/CashierOrderNotifications.tsx) · [Board](../../src/components/operations/OperationsBoard.tsx)

## Jika notifikasi atau koneksi gagal

Periksa publication orders, policy SELECT subscriber, koneksi browser dan console. Untuk pembayaran, periksa log webhook dan status di database. Ketika verifikasi pembayaran berjalan, tracking juga mempunyai pemeriksaan berkala pada kondisi terkait. Jangan menyamakan polling terbatas itu dengan mekanisme semua layar.

Percobaan webhook berulang perlu aman. RPC mengunci data terkait dan menjaga paid agar tidak diturunkan oleh notifikasi berikutnya. Status expired tidak otomatis berarti stok dipulihkan pada seluruh alur. Ikuti SQL dan guard penghapusan order untuk menjelaskan pemulihan stok.

## Latihan

Jelaskan bagaimana pembayaran bisa sudah berhasil di Xendit tetapi browser masih menampilkan verifikasi sesaat. Buat gambar tiga panah untuk return browser, webhook server, dan update Realtime. Jawaban ada pada latihan H.
