# 01 Dasar aplikasi dan peta kode

## Tujuan

Setelah membaca, kamu dapat menunjukkan letak UI, pengambilan data, endpoint, dan definisi database untuk suatu fitur.

## Dari kebutuhan menjadi program

Pelanggan ingin memesan dua minuman dari meja 4. UI meminta nama dan jumlah, kode JavaScript merespons klik, server memeriksa data, lalu database menyimpan pesanan. Browser berikutnya dapat membaca pesanan tersebut. Masing-masing tanggung jawab memiliki tempat di repo.

| Istilah | Arti | Lokasi Dom |
| --- | --- | --- |
| Frontend | Tampilan dan interaksi yang digunakan pengguna | src/app dan src/components |
| Backend | Penanganan request dan operasi server | src/app/api dan helper server di src/lib |
| Service | Fungsi untuk akses data atau alur aplikasi | src/services |
| Database | Tabel, relasi dan fungsi penyimpanan | SQL di supabase/migrations, dijalankan PostgreSQL |
| State | Data yang dipakai antarmuka saat ini | React state dan src/stores |
| Asset | Gambar atau berkas statis | public |
| Type | Deskripsi bentuk data untuk pemeriksaan TypeScript | src/types |

## Peta fitur

| Layar atau aksi | URL | Kode awal |
| --- | --- | --- |
| Home | / | [page.tsx](../../src/app/page.tsx), [Menu](../../src/components/customer/Menu.tsx) |
| Menu | /menu | [page.tsx](../../src/app/menu/page.tsx), [CustomerMenuPage](../../src/components/customer/CustomerMenuPage.tsx) |
| Keranjang | /cart | [CartPage](../../src/components/customer/CartPage.tsx), [cart store](../../src/stores/cart.tsx) |
| Checkout | /checkout | [CheckoutPage](../../src/components/customer/CheckoutPage.tsx) |
| POS | /cashier/billing | [BillingClient](../../src/app/cashier/billing/BillingClient.tsx) |
| Kitchen/Bar | /kitchen dan /bar | [OperationsBoard](../../src/components/operations/OperationsBoard.tsx) |
| Produk | /admin/products | [ProductPage](../../src/components/product/ProductPage.tsx) |
| Stok | /admin/stocks | [page.tsx](../../src/app/admin/stocks/page.tsx) |
| Meja/QR | /admin/tables | [RestaurantTablePage](../../src/components/table/RestaurantTablePage.tsx) |
| Laporan | /admin/reports | [page.tsx](../../src/app/admin/reports/page.tsx) |

## Cara menelusuri

Untuk pertanyaan “tombol checkout ada di mana?”, buka CheckoutPage, cari pemanggilan createOrder, buka definisinya di order.service.ts, lalu buka POST /api/orders. Cari nama RPC yang dipanggil dan lanjutkan ke migration SQL. Pencarian nama fungsi sering lebih cepat daripada menelusuri semua folder.

Ekstensi .ts berisi TypeScript. .tsx memungkinkan TypeScript dan JSX untuk tampilan React. SQL mengubah data atau struktur PostgreSQL. package.json mencatat dependency serta perintah. package-lock.json merekam resolusi dependency yang digunakan npm ci.

## Latihan

Tunjukkan file untuk layar keranjang, state item keranjang, endpoint pembuatan order, dan fungsi SQL pembuat transaksi. Jawaban ada pada latihan A di bab 10.
