# 05 Katalog, stok, meja dan laporan admin

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../../SETUP.md), [addendum](../../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../../KESESUAIAN_DOKUMEN.md).

## Produk dan kategori

/admin/products memakai komponen ProductPage dan form produk. ProductForm.submit membaca FormData, membentuk payload name, category_id, price, stock, station dan description. Jika produk sudah ada, form memanggil updateProductService. Jika baru, createProductService digunakan. Setelah sukses router.refresh memuat kondisi server terbaru dan dialog dapat ditutup melalui onSuccess.

[ProductPage](../../../src/components/product/ProductPage.tsx) · [ProductForm](../../../src/components/product/ProductForm.tsx) · [Product service](../../../src/services/product.service.ts)

Service mengunggah gambar jika ada, kemudian menulis products melalui Supabase. calculateStockStatus memberi out_of_stock untuk nol, low_stock untuk angka sampai 10, dan available untuk sisanya. deleteProductService melakukan soft delete dengan status inactive. getProducts mengecualikan nilai tersebut.

Kategori mempunyai UI dan service sendiri. CategoryForm memanggil operasi simpan kategori yang dipakai products.category_id. Karena ada relasi, penghapusan kategori perlu mempertimbangkan produk yang masih merujuknya. Ikuti hasil service/database ketika menjelaskan perilaku error.

[CategoryPage](../../../src/components/category/CategoryPage.tsx) · [CategoryForm](../../../src/components/category/CategoryForm.tsx) · [Category service](../../../src/services/category.service.ts)

## Gambar produk

uploadProductImage mengompres file menjadi WebP dengan target ukuran melalui browser-image-compression. Nama disusun sebagai products/UUID.webp, diunggah ke bucket product-images, kemudian public URL disimpan pada products.image_url.

Upload Storage dan INSERT produk berjalan sebagai operasi layanan terpisah. Jika INSERT gagal sesudah upload, jangan menyebut seluruh proses atomik tanpa pemeriksaan atau kompensasi tambahan. [Image service](../../../src/services/image.service.ts)

## Monitoring dan penulisan stok

/admin/stocks membaca getProducts lalu menampilkan jumlah dan label stok. Page ini belum memiliki input penyesuaian tersendiri. Stok dapat berubah melalui form produk dan transaksi checkout.

addStockMovement pada stock.service hanya menyisipkan payload ke stock_movements. Fungsi itu sendiri tidak memperbarui products.stock. Keberadaan tabel histori tidak membuktikan seluruh perubahan stok otomatis tercatat. Checkout RPC yang dibaca mengurangi products.stock secara langsung.

[Stok page](../../../src/app/admin/stocks/page.tsx) · [Stock service](../../../src/services/stock.service.ts) · [RPC order](../../../supabase/migrations/20261029143000_xendit_gateway.sql)

## Meja dan QR

RestaurantTablePage menampilkan data restaurant_tables, memvalidasi input UI, lalu memakai createRestaurantTable, updateRestaurantTable atau deleteRestaurantTable. Service langsung menjalankan query tabel sesuai izin Supabase.

QR Code memuat URL /menu?table=N pada origin yang sedang digunakan. Nomor meja terpisah dari ID UUID tabel. orders.table_number berupa teks, sehingga relasinya tidak berbentuk FK table_id pada migration yang diperiksa.

[UI meja](../../../src/components/table/RestaurantTablePage.tsx) · [Table service](../../../src/services/restaurant-table.service.ts)

## Dashboard

getDashboardStats mengambil ID produk dan data order dengan Promise.all. Fungsi menghitung total produk, total order, pending order dan revenue. Kondisi revenue pada service adalah payment_status paid ATAU status completed.

Akibatnya, order completed yang belum paid juga dapat masuk angka revenue service ini. Sebutkan rumus tersebut secara tepat. Ringkasan kasir hanya menghitung paid pada hasil terfilter, sehingga definisi kedua angka belum seragam.

[Dashboard service](../../../src/services/dashboard.service.ts) · [Dashboard page](../../../src/app/admin/dashboard/page.tsx)

## Reports

/admin/reports memanggil getOrders tanpa parameter tanggal dan menampilkan nomor order, status serta total. Input tanggal di JSX belum mengubah query. Untuk demo fitur filter tanggal yang berfungsi, periksa daftar order kasir dengan query param, dan jelaskan perbedaannya jika ditanya.

[Reports page](../../../src/app/admin/reports/page.tsx)

## Tanya jawab fitur

**Hapus menu berarti row database hilang?** deleteProductService menandainya inactive.

**Di mana mengubah ambang low stock?** calculateStockStatus pada service serta label pada halaman stok perlu dicocokkan karena keduanya memiliki aturan tampilan.

**Apakah admin bisa mengelola akun lewat /admin/users?** UI tersebut belum tersedia pada repo yang diperiksa meskipun terdapat pada SDD.

**Bagaimana menambahkan kolom produk baru?** Rancang migration, tipe, field form, payload service dan pembacaan pada menu/detail. Buka setiap titik untuk memastikan data tersimpan dan tampil.
