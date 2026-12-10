# 06 Menelusuri checkout dari klik sampai database

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

## Tujuan

Bisa menjelaskan satu transaksi lengkap sambil membuka file implementasi.

## Data contoh

Meja 4 membeli dua Iced Latte dengan harga Rp28.000 per gelas. Stok awal ilustrasi 10. Setelah order berhasil, total Rp56.000 dan stok menjadi 8. Harga dan jumlah ini data latihan.

## Ikuti enam langkah

1. QR meja membuka /menu?table=4. RestaurantTablePage membuat QR dari URL menu dan nomor meja.
2. Menu page membaca query. Pelanggan menambah produk melalui state keranjang.
3. CheckoutPage mengambil item, nama, nomor meja dan pilihan pembayaran lalu memanggil createOrder.
4. order.service mengirim JSON ke POST /api/orders.
5. Route memeriksa input dan hak akses sumber cashier. Setelah valid, server memanggil create_order_with_items.
6. PostgreSQL membaca harga/stok produk dengan lock dan menulis transaksi. Response sukses mengembalikan order, lalu UI melanjutkan ke pembayaran atau status sesuai pilihan.

[QR meja](../../src/components/table/RestaurantTablePage.tsx) · [CheckoutPage](../../src/components/customer/CheckoutPage.tsx) · [Order service](../../src/services/order.service.ts) · [Order API](../../src/app/api/orders/route.ts)

## Kode asli request browser

```ts
export async function createOrder(payload: CreateOrderPayload) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as Order & { message?: string };
  if (!response.ok)
    throw new Error(result.message || "Order belum dapat dibuat.");
  return result;
}
```

JSON.stringify mengubah object ke teks. Server membaca request.json untuk mengembalikannya menjadi nilai JavaScript. response.ok menunjukkan rentang HTTP 2xx. Promise yang gagal ditangani oleh pemanggil agar UI dapat memberi pesan.

## Pemeriksaan sebelum RPC

Route membatasi sumber customer/cashier, pilihan bayar, jumlah item, UUID produk, integer quantity dan panjang nama. Order POS memerlukan role cashier/admin. Metode customer saat ini cash atau xendit, sesuai pengaturan.

CreateOrderPayload pada TypeScript memiliki price, tetapi route meneruskan hanya product_id dan quantity untuk rincian ke RPC. Total resmi dibaca dari harga database. Mengubah harga di browser tidak menjadi dasar nominal resmi transaksi. [Payload dan tipe](../../src/types/order.ts)

## Di dalam database

Cari definisi create_order_with_items pada migration Xendit. Baca parameter, validasi, loop item, penguncian produk, perhitungan total, lalu INSERT order, item dan pembayaran serta UPDATE stok.

FOR UPDATE melindungi stok saat beberapa transaksi bersamaan. INSERT detail menyimpan harga snapshot. Jika fungsi melempar exception, transaksi database terkait tidak selesai sebagian. [SQL transaksi](../../supabase/migrations/20261029143000_xendit_gateway.sql)

Satu transaksi SQL tidak mencakup request jaringan ke Xendit yang berjalan sesudahnya. Jika provider gagal dihubungi, jangan menyatakan order otomatis dibatalkan tanpa mengikuti mekanisme retry serta pembatasan yang ada di kode.

## Membaca Network browser

Saat latihan pada aplikasi yang disiapkan kelompok, buka Developer Tools lalu Network. Jalankan checkout satu kali, pilih request /api/orders, lalu amati method, payload, status dan response. Catat UUID order dan buka detailnya. Gunakan data uji agar transaksi latihan mudah dikenali.

HTTP 201 berarti order berhasil dibuat. HTTP 400 menunjukkan input tidak valid. HTTP 403 menunjukkan akses tidak berhak pada jalur terkait. Konflik stok atau metode bisa menghasilkan 409. Kegagalan layanan dapat menghasilkan 503. Daftar ini mengikuti route order dan tidak berarti semua API memakai pemetaan persis sama.

## Latihan

Buka empat file sesuai urutan UI → service → API → SQL. Untuk setiap file, sebutkan satu hal yang diperiksa dan hasil yang diteruskan. Jawaban ada pada latihan F.
