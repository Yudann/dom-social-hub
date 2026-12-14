# 05 Katalog, stok, meja dan laporan admin

Materi implementasi upgrade Dom Social Hub, 10 Desember 2026. Setup produksi mengikuti [SETUP](../../SETUP.md); bukti dan batas verifikasi mengikuti [TEST_RESULTS](../../TEST_RESULTS.md). PDF SRS/SDD tetap merupakan dokumen sumber yang belum direvisi.

## Produk dan kategori

`/admin/products` memakai ProductPage (server) dan ProductCatalog (client). Pencarian mencocokkan nama, deskripsi, atau kategori tanpa membedakan huruf besar/kecil. Pilihan kategori berasal dari produk aktual; pencarian dan kategori digabungkan. Reset mengembalikan seluruh daftar. Tabel menampilkan jumlah hasil dan pesan kosong.

ProductForm membentuk metadata name, category_id, price, station, description. Stok awal hanya dikirim saat membuat produk. Edit produk tidak mengirim stock/status; productMetadataSchema juga membuang field tersebut dari payload lama. Karena itu form yang dibuka sebelum penjualan tidak mengembalikan stok yang sudah terjual. Penyesuaian berikutnya dilakukan di halaman stok.

Product service mengunggah gambar bila ada lalu menulis melalui sesi Supabase dan RLS admin setelah cutover. Produk dinonaktifkan dengan status inactive, bukan dihapus secara fisik. Kategori tidak dapat dihapus bila FK produk masih merujuknya.

VariantEditor mendukung tambah, edit nama/tambahan harga, serta aktif/nonaktif. Form menyediakan simpan, batal, pesan gagal dan busy state. Varian memakai stok bersama produk dasar. Perubahan master varian tidak mengubah snapshot nama/harga pada transaksi terdahulu; checkout baru menolak varian nonaktif dan membaca harga server terbaru.

## Gambar produk

uploadProductImage memvalidasi MIME/ukuran, mengompres menjadi WebP dan menyimpan public URL dari bucket product-images. Upload Storage dan penulisan produk merupakan operasi terpisah; jangan mengklaim keduanya atomik. Kredensial service-role tidak dikirim ke browser.

## Penyesuaian stok

`/admin/stocks` menyediakan input delta, alasan dan riwayat. API `/api/admin/stocks` memverifikasi admin dan menjalankan adjust_product_stock. RPC mengunci saldo, menolak saldo negatif dan menyimpan pelaku/alasan. Trigger ledger mencatat perubahan saldo; release order memakai stock_restored_at agar stok tidak dipulihkan dua kali. Saldo awal upgrade berlabel bukan rekonstruksi histori yang tidak diketahui.

## Meja dan QR

RestaurantTablePage mengelola restaurant_tables dengan RLS admin. QR berisi `/menu?table=N`; server memverifikasi meja aktif sebelum checkout. table_number merupakan snapshot teks transaksi, bukan FK table_id hasil rekonstruksi. Uji cetak/scan fisik tetap memerlukan perangkat nyata.

## Dashboard dan laporan

Dashboard, Reports dan ringkasan kasir menggunakan agregasi database dom_sales_report sejak 11 Desember 2026. summarizeOrders tetap dipakai untuk pengujian domain/rujukan invariant. Revenue hanya menghitung payment_status paid; completed saja tidak cukup. Periode memakai created_at dalam WIB, tanggal akhir inklusif melalui batas awal hari berikutnya. Laporan ini cohort pesanan, bukan laporan arus kas menurut paid_at.

Reports menghubungkan filter tanggal ke query; ringkasan per metode dan produk terlaris berasal dari periode yang sama. Ekspor tetap di luar cakupan SRS. Data kosong/gagal harus dibedakan dari pendapatan nol yang sah.

## Pengguna staf

`/admin/users` menampilkan profil Google, role dan akses aktif. Admin menetapkan salah satu admin/cashier/kitchen/bar melalui API/RPC terverifikasi. Akun baru default tanpa role dan tidak aktif. Admin tidak boleh mencabut akses dirinya sendiri. Bootstrap pertama memerlukan identitas Google nyata dan SQL pemilik, sesuai SETUP.

## Verifikasi

Tes PostgreSQL membuktikan RLS, validasi stok, snapshot dan pembayaran atomik pada fixture. Browser fixture menguji pencarian/filter dan interaksi varian dengan respons provider mock; ini bukan bukti login staf atau upload live. UAT Google/Storage/Midtrans/Realtime dilakukan setelah konfigurasi dan cutover siap.


## Pembaruan implementasi 14 Desember 2026

Status yang berlaku ada pada [CURRENT_STATUS.md](../../CURRENT_STATUS.md). Reaktivasi produk, informasi rekening satu simpan, halaman privasi, histori stok/pengguna/order/rekonsiliasi berhalaman dan keputusan admin kini mempunyai jalur software. Catatan keputusan tidak memindahkan dana atau mengubah stok; Midtrans tetap sandbox. Panduan operasional dan batas bukti ada pada [OPERATIONS_RUNBOOK.md](../../OPERATIONS_RUNBOOK.md) dan [EXECUTION_20261214.md](../../EXECUTION_20261214.md). Jangan membaca status pending historis sebagai hasil terkini.
