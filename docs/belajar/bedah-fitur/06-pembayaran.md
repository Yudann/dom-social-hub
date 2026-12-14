# Bedah fitur pembayaran Dom Social Hub

## Entry point

- Customer: /checkout → /payment/[id] → tombol Midtrans Snap.
- POS: /cashier/billing → /cashier/payment → manual atau Snap sandbox.
- Admin: /admin/payments untuk toggle dan satu tombol simpan.
- Riwayat: /orders/[id] dan ReceiptCard memakai data server.

## Telusuri file

1. src/components/payment/MidtransCheckoutButton.tsx memuat Snap saat diperlukan dan mengirim hanya orderId.
2. src/app/api/payments/midtrans/checkout/route.ts memverifikasi akses perangkat/staf dan memesan referensi transaksi.
3. src/lib/midtrans.ts meminta token/status dari endpoint sandbox; nominal dari order server.
4. src/lib/midtrans-status.ts memverifikasi signature dan memetakan status/fraud.
5. Notification route memverifikasi provider lalu memanggil apply_midtrans_status secara atomik.
6. Callback browser meminta server memeriksa status; tidak menandai paid.
7. confirm_manual_payment memvalidasi role, nominal tunai, metode aktif, dan menolak referensi gateway.
8. release_order_stock adalah satu jalur pemulihan stok idempoten.

## Kasus yang harus dapat dijelaskan

- Klik Snap dua kali: token/reservasi yang sama.
- Callback lebih dahulu dari webhook: UI menunggu verifikasi server.
- Webhook ganda: paid tidak diturunkan dan stok tidak ditambah dua kali.
- Expired: order batal, saldo dipulihkan satu kali, checkout baru memvalidasi stok lagi.
- Late paid setelah release: transaksi tetap tersimpan dan memerlukan rekonsiliasi.
- Hasil pembuatan token tidak diketahui: jangan membuat charge lain secara otomatis.
- Histori Xendit: record/helper/webhook lama dipertahankan; checkout baru 410.

URL dashboard/provider dan konfigurasi persis ada pada [SETUP](../../SETUP.md). Bukti lokal bukan transaksi sandbox nyata; lihat [TEST_RESULTS](../../TEST_RESULTS.md).


## Pembaruan implementasi 14 Desember 2026

Status yang berlaku ada pada [CURRENT_STATUS.md](../../CURRENT_STATUS.md). Reaktivasi produk, informasi rekening satu simpan, halaman privasi, histori stok/pengguna/order/rekonsiliasi berhalaman dan keputusan admin kini mempunyai jalur software. Catatan keputusan tidak memindahkan dana atau mengubah stok; Midtrans tetap sandbox. Panduan operasional dan batas bukti ada pada [OPERATIONS_RUNBOOK.md](../../OPERATIONS_RUNBOOK.md) dan [EXECUTION_20261214.md](../../EXECUTION_20261214.md). Jangan membaca status pending historis sebagai hasil terkini.
