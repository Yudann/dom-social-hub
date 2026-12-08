# 06 Pengaturan pembayaran, Xendit dan konfirmasi manual

## Pengaturan admin

/admin/payments memuat pengaturan awal lalu menyerahkannya ke PaymentSettingsClient. Komponen memiliki settings untuk draft dan saved untuk keadaan terakhir. change mengubah pilihan lokal dan save mengirim semua baris ke PUT /api/admin/payment-settings.

Kolom enabled mengatur metode yang tersedia pada jalur kasir. customer_enabled mengatur pilihan pelanggan. Saat customer_enabled diaktifkan, metode ikut enabled. Saat enabled dimatikan, customer_enabled ikut false. UI menyediakan satu tombol Simpan perubahan dan indikator perubahan belum tersimpan.

[PaymentSettingsClient](../../../src/components/admin/PaymentSettingsClient.tsx) · [API settings](../../../src/app/api/admin/payment-settings/route.ts) · [Payment settings service](../../../src/services/payment-settings.service.ts)

Route memeriksa sesi admin dan payload, kemudian memakai save_payment_choices. RPC menyimpan kumpulan pengaturan pada database. Migration pilihan bayar mendefinisikan aturan terkait. Pada codebase ini nama kolom metode kasir adalah enabled. [Migration pilihan](../../../supabase/migrations/20261029180000_payment_choice_cleanup.sql)

## Bayar manual

Customer memilih cash sebagai representasi Bayar di kasir. Sesudah pembayaran diterima, cashier/admin memakai manual-confirm. Endpoint mengambil order/payment dan memeriksa metode serta kondisi yang diperbolehkan, lalu memanggil confirm_manual_payment.

Fungsi SQL menandai paid dan dapat memindahkan order pending menjadi processing. Beberapa kondisi transaksi online membatasi penggunaan konfirmasi manual, sehingga baca guard sebelum menganggap kasir bebas mengganti metode setiap saat.

[Konfirmasi manual](../../../src/app/api/payments/manual-confirm/route.ts) · [Service confirmPayment](../../../src/services/order.service.ts)

## Membuat sesi Xendit

POST /api/payments/xendit/checkout membaca orderId, status order dan payment. Endpoint menangani kondisi order sudah paid dan kondisi sesi yang dapat dipakai kembali atau perlu proses lanjutan sesuai kode. createXenditPaymentSession melakukan POST ke API sessions dengan mode PAYMENT_LINK dan session_type PAY.

Response valid mempunyai payment_session_id dan payment_link_url. Metadata provider disimpan pada payments. UI memperoleh redirectUrl dan membuka halaman provider.

[Checkout gateway](../../../src/app/api/payments/xendit/checkout/route.ts) · [Xendit helper](../../../src/lib/xendit.ts) · [Checkout button](../../../src/components/payment/XenditCheckoutButton.tsx)

## Notifikasi pembayaran

Webhook notification memeriksa x-callback-token sebelum memproses payload. Event yang diproses adalah payment_session.completed dan payment_session.expired. Handler mengambil sesi aktual dari Xendit, memeriksa identitas sesi, nominal, mata uang dan referensi yang diperlukan, lalu mencari payment yang cocok.

apply_xendit_payment_status mengunci record terkait dan menyimpan hasil pembayaran. Guard menjaga pembayaran paid agar tidak diturunkan oleh event berikutnya. Penanganan sample dashboard Xendit juga terdapat pada route, sehingga HTTP 200 callback test saja belum membuktikan transaksi sandbox lengkap sudah paid.

[Notification](../../../src/app/api/payments/xendit/notification/route.ts) · [RPC gateway](../../../supabase/migrations/20261029143000_xendit_gateway.sql)

## Pelanggan kembali ke aplikasi

/payment/return membaca order_id dan result. Jika order customer sudah paid, halaman mengarah ke /orders/ID?payment=success. Jika belum final, kondisi verifying atau cancelled dipilih. Order dengan source cashier diarahkan ke /cashier/orders.

Query return tidak mengubah pembayaran menjadi paid. Halaman detail membaca status tersimpan dan dapat menampilkan proses verifikasi sampai server selesai memperbarui data.

[Return page](../../../src/app/payment/return/page.tsx) · [Tracking](../../../src/components/customer/OrderTrackingClient.tsx)

## Tanya jawab fitur

**Kenapa selesai membayar belum langsung lunas pada UI?** Webhook dan navigasi browser dapat tiba dalam urutan berbeda. UI membaca data server yang diverifikasi.

**Apakah Xendit sama dengan QRIS?** Xendit adalah penyedia integrasi. Kanal yang ditampilkan pada sesi mengikuti konfigurasi provider. QRIS manual di kasir mempunyai konfirmasi yang berbeda.

**Bagaimana membuktikan satu transaksi sukses?** Cocokkan order/payment, referensi sesi, hasil verifikasi webhook, dan payment_status paid. Token serta key tidak perlu ditampilkan saat presentasi.

**Apa yang ditunjukkan saat dosen meminta kode pembayaran?** Mulai dari pemilihan checkout, endpoint sesi, helper provider, notification, RPC, lalu return page.
