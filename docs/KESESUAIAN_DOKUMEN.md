# Kesesuaian SRS dan SDD dengan implementasi Dom Social Hub

Audit ini membandingkan PDF versi 1.0 dengan kode aplikasi pada 8 Desember 2026. Nomor halaman PDF menghitung halaman pertama berkas sebagai halaman 1. Angka halaman cetak bisa berbeda. SRS dan SDD tetap dipertahankan sebagai dokumen sumber.

## Hasil pemeriksaan

Pembagian modul pelanggan, kasir, Kitchen/Bar, dan admin pada SDD 3.2.1 sesuai dengan pembagian area aplikasi. Detail autentikasi, pembayaran, data, serta beberapa layar perlu diselaraskan. Sebagian wireframe menggambarkan target pengembangan yang belum memiliki halaman atau interaksi lengkap.

| Pembahasan dokumen | Implementasi saat ini dan bukti kode | Penyesuaian dokumen |
| --- | --- | --- |
| SRS 2.1/3.1 dan SDD 3.2/sequence login, Google OAuth dengan Supabase Auth. SRS PDF 10, SDD PDF 13 dan 35. | Email/password dari users dan cookie HMAC. [Auth service](../src/services/auth.service.ts), [login API](../src/app/api/auth/login/route.ts), [session-token](../src/lib/session-token.ts). | Ganti alur, aktor eksternal Google, tabel profiles, dan ilustrasi tombol login agar sesuai implementasi, atau tandai sebagai target. |
| SRS FR-08 dan SDD payment, Midtrans Snap dan VA BCA. SDD PDF 23, 37, 44. | Xendit Payment Session. [Helper](../src/lib/xendit.ts), [checkout API](../src/app/api/payments/xendit/checkout/route.ts), [notification API](../src/app/api/payments/xendit/notification/route.ts). | Perbarui provider, endpoint, sequence, dan tampilan redirect. Kanal tersedia mengikuti sesi/provider. |
| SDD 4 merancang profiles, stocks, cafe_tables, product_variants. PDF 16–21. | Login membaca users. Stok ada pada products.stock. Meja bernama restaurant_tables. Varian produk belum ditemukan pada skema/checkout yang diperiksa. [DDL produk](../supabase/migrations/001_product_module.sql), [DDL meja](../supabase/migrations/004_hardy_operational_integrity.sql). | Samakan kamus data, ERD/class diagram, dan nama tabel dengan migration. |
| SDD order_code, table_id, source self_order/pos, unit_price dan product_name snapshot. PDF 19. | orders.order_number, table_number teks, source customer/cashier. order_items.price menyimpan harga. Snapshot nama produk belum ditemukan dalam DDL order. [DDL](../supabase/migrations/order-migration.sql), [RPC](../supabase/migrations/20261029143000_xendit_gateway.sql). | Perbarui nama/tipe kolom dan relasi meja. |
| Pengelolaan pengguna/role, SDD PDF 50 dan route /admin/users pada PDF 59. | Role dipakai guard dan sesi. Halaman /admin/users belum ditemukan di src/app/admin. | Bedakan pengaturan akun lewat database dengan fitur UI manajemen pengguna yang direncanakan. |
| Pager fisik dan input nomor pager, SRS 3.9, SDD PDF 45/52. | Field pager dan integrasi perangkat pager belum ditemukan pada alur POS/schema yang diperiksa. [BillingClient](../src/app/cashier/billing/BillingClient.tsx). | Tandai sebagai rancangan operasional lanjutan. Notifikasi suara browser adalah fitur terpisah. |
| Laporan tanggal/performa, SDD PDF 51/55. | Reports menampilkan daftar order. Input tanggal belum terhubung ke query. Dashboard mempunyai ringkasan sendiri. [Reports](../src/app/admin/reports/page.tsx), [dashboard service](../src/services/dashboard.service.ts). | Jangan menyebut filter periode Reports sudah selesai. |
| Stok dengan input ubah jumlah pada wireframe SDD PDF 50. | /admin/stocks menampilkan tabel stok dan label. Pada halaman itu belum ada input penyesuaian. [Stok](../src/app/admin/stocks/page.tsx). | Samakan wireframe dengan layar monitoring atau jelaskan rancangan input sebagai pengembangan. |
| SDD getOrdersForStation membaca order paid, PDF 23. | OperationsBoard menyaring status belum selesai/batal dan item sesuai stasiun. Filter visibleOrders tidak mensyaratkan paid. [OperationsBoard](../src/components/operations/OperationsBoard.tsx). | Revisi deskripsi antrean dan kebijakan pembayaran sebelum pengerjaan. |
| SDD menyebut status gagal/expired mengembalikan stok, PDF 41. | apply_xendit_payment_status memperbarui pembayaran dan order. Pemulihan stok terdapat di delete_pending_order dengan pembatasan tertentu. [SQL gateway](../supabase/migrations/20261029143000_xendit_gateway.sql). | Hindari klaim stok otomatis pulih untuk semua pembayaran kedaluwarsa. |
| SDD membatasi perubahan status ke Kitchen/Bar/admin, PDF 41. | API status juga mengizinkan cashier. Kitchen/Bar diperiksa untuk maju satu tahap. [Status API](../src/app/api/orders/%5Bid%5D/status/route.ts). | Sesuaikan matriks role dan transisi. |

## Peta layar dokumen ke UI dan file

Tabel berikut bisa dipakai saat dosen meminta menunjukkan layar. Buka URL aplikasinya, lalu buka entry page dan komponen UI. Komponen yang sama dapat digunakan beberapa halaman.

| Layar SDD dan halaman PDF | URL aplikasi | Entry page dan komponen UI |
| --- | --- | --- |
| Login staf, PDF 46 | /login | [page](../src/app/login/page.tsx). Bentuk login aktual memakai email/password. |
| Menu digital, PDF 47 | / dan /menu | [Home](../src/app/page.tsx), [Menu](../src/components/customer/Menu.tsx), [menu page](../src/app/menu/page.tsx), [CustomerMenuPage](../src/components/customer/CustomerMenuPage.tsx). Gambar berlabel Menu Digital pada SDD menampilkan home/greeting dan favorit, sehingga demonstrasikan kedua URL. |
| Keranjang/Checkout, PDF 47 | /cart dan /checkout | [CartPage](../src/components/customer/CartPage.tsx), [CheckoutPage](../src/components/customer/CheckoutPage.tsx). Screenshot keranjang pada dokumen belum menunjukkan formulir checkout. |
| Status order, PDF 48 | /orders/[id] | [Entry](../src/app/orders/%5Bid%5D/page.tsx), [OrderTrackingClient](../src/components/customer/OrderTrackingClient.tsx). |
| POS kasir, PDF 48 | /cashier/billing | [Entry](../src/app/cashier/billing/page.tsx), [BillingClient](../src/app/cashier/billing/BillingClient.tsx). |
| Daftar pesanan kasir, PDF 48 | /cashier/orders | [Entry](../src/app/cashier/orders/page.tsx), [OrdersList](../src/app/cashier/orders/OrdersList.tsx). |
| Kitchen/Bar, PDF 49 | /kitchen dan /bar | [Kitchen](../src/app/kitchen/page.tsx), [Bar](../src/app/bar/page.tsx), [OperationsBoard](../src/components/operations/OperationsBoard.tsx). |
| Dashboard admin, PDF 49 | /admin/dashboard | [Entry](../src/app/admin/dashboard/page.tsx), [DashboardStats](../src/components/dashboard/DashboardStats.tsx). |
| Kelola kategori/menu, PDF 49 | /admin/products dan /admin/categories | [ProductPage](../src/components/product/ProductPage.tsx), [CategoryPage](../src/components/category/CategoryPage.tsx). Implementasi memisahkan route kategori dan produk. |
| Kelola stok, PDF 50 | /admin/stocks | [Page](../src/app/admin/stocks/page.tsx). Nama route aktual memakai stocks. |
| Meja dan QR, PDF 50 | /admin/tables | [Page](../src/app/admin/tables/page.tsx), [RestaurantTablePage](../src/components/table/RestaurantTablePage.tsx). |
| Pengguna/role, PDF 50 | Belum tersedia | Route /admin/users pada dokumen belum memiliki UI di repo. |
| Laporan, PDF 51 | /admin/reports | [Page](../src/app/admin/reports/page.tsx). Tampilkan perilaku filter sesuai status implementasi. |

## Menjawab pertanyaan dosen

Jika ditanya struktur pada dokumen ada di mana dalam aplikasi, jawab dengan urutan kebutuhan, layar, komponen, dan alur data. Contoh untuk checkout dapat dijelaskan seperti ini.

> Pada SDD bagian 6 ada rancangan keranjang dan checkout. Implementasinya berada di /cart dan /checkout. Halaman checkout memakai CheckoutPage.tsx. Saat tombol checkout ditekan, createOrder di order.service.ts mengirim request ke POST /api/orders. Server memvalidasi input lalu memanggil create_order_with_items di PostgreSQL untuk membuat transaksi dan mengurangi stok.

Untuk bagian yang belum sesuai, sampaikan bentuk rancangannya dan keadaan kode secara langsung. Contoh login dapat dijelaskan sebagai berikut.

> Dokumen versi 1.0 masih merancang login Google. Implementasi yang didemokan memakai email/password dengan cookie sesi aplikasi. Bagian autentikasi pada SRS, sequence diagram SDD, dan wireframe login perlu direvisi agar konsisten.

Pada pengujian UI/UX, periksa juga apakah tombol pada wireframe mempunyai aksi di layar aktual. Kesesuaian judul halaman saja belum membuktikan input, filter, penyimpanan, atau integrasi sudah tersedia.

## Urutan revisi dokumen yang disarankan

1. Perbarui autentikasi dan pembayaran pada SRS, lalu ikuti seluruh rujukannya pada SDD.
2. Samakan kamus data, class diagram/ERD, daftar endpoint, dan matriks hak akses dengan kode.
3. Perbarui wireframe login, pembayaran, stok, dan laporan. Tandai varian, pager, dan kelola pengguna sebagai rencana jika tetap dipertahankan.
4. Lengkapi setiap layar dengan URL aktual dan nama komponen dari peta di atas.
5. Saat demonstrasi, pakai data contoh yang sama dari menu sampai struk agar alur mudah diikuti.
