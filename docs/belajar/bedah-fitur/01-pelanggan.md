# 01 Home, menu, profil dan keranjang

## Tujuan dan titik masuk

Pelanggan melihat menu, memilih produk dan menyusun pesanan tanpa akun staf. Home berada di /, menu di /menu, detail di /menu/[id], keranjang di /cart, dan profil di /account.

| Titik kode | Yang dikerjakan |
| --- | --- |
| [Home page](../../../src/app/page.tsx) | Menyusun halaman awal, metadata terstruktur dan pengambilan produk |
| [Menu](../../../src/components/customer/Menu.tsx) | Home pelanggan, produk favorit dan tombol tambah |
| [Menu page](../../../src/app/menu/page.tsx) | Membaca query meja dan memanggil getProducts |
| [CustomerMenuPage](../../../src/components/customer/CustomerMenuPage.tsx) | Kategori, pencarian, pengurutan dan pemisahan menu habis |
| [ProductDetailPage](../../../src/components/customer/ProductDetailPage.tsx) | Detail, pemilih jumlah dan addToCart |
| [cart.tsx](../../../src/stores/cart.tsx) | CartProvider dan operasi state bersama |
| [CartPage](../../../src/components/customer/CartPage.tsx) | Daftar item, ubah jumlah, hapus dan lanjut checkout |

## Menu dibaca dari mana

getProducts mengambil products beserta relasi categories, mengecualikan status inactive, lalu mengurutkan created_at menurun. Data diteruskan sebagai props. Daftar pada browser kemudian difilter dan diurutkan di CustomerMenuPage. Jadi memilih kategori atau pencarian menggunakan produk yang sudah dimuat. [Product service](../../../src/services/product.service.ts)

Filter memiliki state aktif dan draft. openFilters menyalin pilihan aktif ke draft. resetDraftFilters mengembalikan draft ke nilai awal. applyFilters menerapkan pilihan. filtered memeriksa query, kategori dan availableOnly, kemudian mengurutkan menurut harga atau nama. availableProducts dan unavailableProducts memisahkan stok positif dari stok habis. Bagian sedang habis diletakkan setelah kelompok produk tersedia.

Home memakai produk stok positif dan mengambil tiga pertama sebagai featured. Daftar ini berasal dari urutan data produk, sehingga jangan menyebutnya peringkat penjualan otomatis.

## Apa yang terjadi saat tambah produk

1. Tombol pada kartu atau detail memanggil add dari useCart.
2. CartProvider memeriksa apakah product_id sudah ada.
3. Jika sudah, state quantity diperbarui dengan batas product.stock. Jika belum, item baru dimasukkan.
4. React merender jumlah dan total terbaru. FloatingCartBar menampilkan ringkasan keranjang pada permukaan pelanggan yang memakainya.
5. Effect menyimpan state ke localStorage setelah pemuatan penyimpanan awal siap.

CartItem membawa product_id, name, price, quantity, stock dan image_url. Harga dalam state membantu tampilan. Database menentukan harga resmi ketika membuat order.

ProductDetailPage.addToCart memanggil add berulang sebanyak quantity yang dipilih. Pelajari bagian ini untuk menjelaskan hubungan pemilih jumlah dengan state keranjang. [Detail](../../../src/components/customer/ProductDetailPage.tsx)

## Dari QR menjadi nomor meja

RestaurantTablePage membentuk URL berdasarkan origin aplikasi dan /menu?table=N, lalu memakai qrcode. Menu page membaca table, melakukan trim serta pembatasan panjang, dan meneruskannya ke komponen/store. Keranjang membawa tableNumber ke checkout. Nilai ini berupa konteks URL dan bukan bukti identitas pelanggan atau validasi kehadiran fisik. [QR](../../../src/components/table/RestaurantTablePage.tsx)

## Profil pelanggan

getCustomerProfile dan saveCustomerProfile membaca/menulis nama dan phone di localStorage. Checkout mengisi nama dan nomor dari profil. Sesudah order berhasil, nama serta nomor yang digunakan disimpan lagi ke profil perangkat.

Payload createOrder pada checkout mengirim customer_name dan table_number. Nomor telepon divalidasi serta disimpan lokal pada alur ini, tetapi tidak dikirim sebagai kolom order oleh CheckoutPage. [Profile helper](../../../src/lib/customer-profile.ts) · [Checkout](../../../src/components/customer/CheckoutPage.tsx)

## Tanya jawab fitur

**Mengapa keranjang tetap ada ketika kembali ke Home?** Halaman berbagi CartProvider, dan state disimpan pada browser.

**Apakah menambah ke keranjang langsung mengurangi stok?** add memperbarui state. Pengurangan stok resmi terjadi saat RPC order berhasil.

**Kalau harga atau stok berubah setelah produk masuk keranjang?** Backend memeriksa ulang produk saat transaksi, sehingga tampilan keranjang dapat tertinggal dari kondisi database.

**Di mana menambah pilihan urut baru?** Mulai dari state sortOrder, kontrol sheet dan comparator filtered di CustomerMenuPage. Jelaskan kebutuhan perubahan itu sebagai rencana, bukan fitur yang sudah ada.
