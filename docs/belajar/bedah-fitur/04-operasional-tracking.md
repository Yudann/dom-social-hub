# 04 Kitchen, Bar, tracking dan struk

## Kitchen dan Bar

Halaman /kitchen dan /bar mengambil data order dan memakai OperationsBoard dengan parameter station. Board bersama membagi item berdasarkan products.station. Jika station belum diisi, isBeverage memakai fallback klasifikasi. stationItems menghasilkan subset item untuk dapur atau bar.

[Kitchen](../../../src/app/kitchen/page.tsx) · [Bar](../../../src/app/bar/page.tsx) · [OperationsBoard](../../../src/components/operations/OperationsBoard.tsx)

visibleOrders menyaring order yang belum completed/cancelled dan memiliki item untuk station aktif. Filter ini tidak mensyaratkan payment_status paid. Jadi persyaratan dokumen tentang antrean hanya pesanan lunas perlu diselaraskan jika kebijakan operasionalnya memang demikian.

## Perubahan status

Board.advance menentukan tahap selanjutnya dan memanggil updateOrderStatus. Service mengirim PATCH /api/orders/ID/status. Route membaca sesi, memeriksa UUID, bentuk request dan pilihan status. Untuk kitchen/bar, perubahan harus sesuai nextStatus dari keadaan order yang dibaca.

Alur normal adalah pending → processing → ready → completed. API juga mengenali cancelled. Status berada pada orders, sehingga satu order campuran makanan dan minuman tetap berbagi tahap operasional.

[Order service](../../../src/services/order.service.ts) · [Status route](../../../src/app/api/orders/%5Bid%5D/status/route.ts)

Contoh, satu order berisi burger dan latte. Kitchen melihat burger dan Bar melihat latte, tetapi perubahan status dari salah satu board memengaruhi order yang sama. Pembagian pekerjaan per item secara independen belum dimodelkan dengan ticket/status per item.

Board berlangganan perubahan tabel orders lalu meminta router.refresh. Refresh mengambil kondisi terbaru untuk board. Pengelompokan stasiun pada UI perlu dibedakan dari pemeriksaan otorisasi server, yang saat ini memeriksa role dan urutan status terkait.

## Riwayat perangkat pelanggan

/orders adalah Client Component yang membaca readCustomerOrderIds lalu memanggil getCustomerOrders. Helper menggabungkan daftar tersimpan dan ID terakhir, memvalidasi UUID, menghapus duplikat, dan membatasi maksimal 50 ID. Query getCustomerOrders mengambil order yang ID-nya berada dalam daftar tersebut.

[Orders page](../../../src/app/orders/page.tsx) · [History helper](../../../src/lib/customer-order-history.ts) · [Service](../../../src/services/order.service.ts)

Identitas daftar riwayat adalah UUID tersimpan pada browser. Mengisi nama atau nomor yang sama pada perangkat lain tidak otomatis membawa daftar UUID. Batas penyimpanan perangkat ini juga tidak boleh dianggap sebagai otorisasi database per pelanggan. Hak baca sebenarnya mengikuti policy database yang diterapkan.

## Detail status dan struk

/orders/[id] memuat detail awal dan memberikannya ke OrderTrackingClient. Client berlangganan UPDATE orders dengan filter ID. payload.new digabungkan ke state lokal, sehingga timeline dan pembayaran mengikuti perubahan.

Saat return pembayaran masih diverifikasi, client mempunyai pemeriksaan berkala pada kondisi itu. OrderStatusArtwork memberi visual status. ReceiptCard menangani tampilan struk dan fasilitas cetak sesuai pemanggilan komponennya.

[Detail page](../../../src/app/orders/%5Bid%5D/page.tsx) · [Tracking](../../../src/components/customer/OrderTrackingClient.tsx) · [ReceiptCard](../../../src/components/order/ReceiptCard.tsx)

## Tombol notifikasi pelanggan

CustomerNotifications mengambil ID order perangkat, memuat kondisi order dan membandingkannya dengan snapshot status tersimpan. Komponen menyimpan daftar notifikasi dan kondisi baca pada localStorage. Channel aktif membantu mendeteksi pembaruan order yang sedang berjalan.

readNotifications menyaring notifikasi agar sesuai kumpulan ID perangkat. Maksimal notifikasi disimpan dibatasi 40. Fitur ini menyampaikan kejadian aplikasi pada browser terkait. [Komponen](../../../src/components/customer/CustomerNotifications.tsx)

## Tanya jawab fitur

**Apakah pelanggan harus memasukkan nomor order terus?** Riwayat perangkat mengingat ID order sesudah checkout. Detail spesifik tetap memakai ID pada URL.

**Mengapa makanan dan minuman satu order ikut berubah bersama?** Satu kolom orders.status dipakai bersama. Board hanya membagi tampilan item.

**Di mana mengganti teks timeline?** Mulai dari statusSteps pada OrderTrackingClient. Perubahan kode status juga perlu konsistensi tipe, API dan database.
