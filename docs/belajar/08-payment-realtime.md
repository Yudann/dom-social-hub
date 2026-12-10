# Pembayaran dan sinkronisasi pesanan

Panduan ini mengikuti kode upgrade 10 Desember 2026. Provider baru adalah Midtrans Snap **sandbox**. Xendit hanya kompatibilitas histori.

## Dari checkout ke paid

Checkout membuat order, item snapshot, payment pending dan pengurangan stok dalam satu RPC. Browser tidak mengirim harga final yang dipercaya server. Setelah itu tombol Snap memanggil /api/payments/midtrans/checkout.

reserve_midtrans_payment mengunci order/payment dan menyimpan referensi provider sebelum request Snap. Klik berikutnya mengembalikan token yang sama. Hasil request yang tidak diketahui tidak boleh di-reset sembarangan.

Browser callback memanggil /api/payments/midtrans/status. Webhook /api/payments/midtrans/notification memeriksa SHA512 signature dengan Signature Secret Key, kemudian mengambil status langsung dari Midtrans. RPC apply_midtrans_status mencocokkan nominal/order dan mempertahankan paid terhadap event terlambat.

Pembayaran manual menggunakan confirm_manual_payment, role kasir/admin, nominal tunai mencukupi dan recorded_by. Gateway aktif tidak dapat diganti menjadi manual.

## Stok dan pengerjaan

failed final/expire membatalkan order dan memanggil release_order_stock. stock_restored_at mencegah release kedua. Paid yang datang setelah release dicatat paid + cancelled + requires_review; kasir melakukan rekonsiliasi.

payment_status berbeda dari orders.status. Order paid masuk antrean Kitchen/Bar. Tahap pengerjaan tetap order-level dan bergerak pending → processing → ready → completed.

## Realtime yang aman

Staf menerima postgres_changes dengan sesi Google dan policy role. Pelanggan baru membuktikan akses dengan cookie acak HttpOnly; browser tidak memiliki SELECT publik atas seluruh orders.

Server /api/customer/order-events memeriksa akses, berlangganan Supabase Realtime, dan meneruskan hanya id/status/payment_status melalui SSE. Reconnect otomatis dan polling 3 detik merupakan pemulihan. Identitas nama/telepon tidak dipakai untuk memperoleh histori.

## Pengujian

npm test memeriksa signature/mapping/nominal/tanggal/ownership. npm run test:db memeriksa transaksi dan RLS pada PostgreSQL terisolasi. OAuth, QRIS/BCA sandbox, webhook publik dan event Realtime live tetap memerlukan pengujian pada environment yang telah dikonfigurasi.

Lihat [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [hasil uji](../TEST_RESULTS.md).
