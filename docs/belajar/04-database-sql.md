# 04 Merancang database dan membaca SQL

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

## Tujuan

Bisa membuat tabel sederhana, menjelaskan relasi Dom, membaca JOIN, dan menerangkan konsistensi checkout.

## Dari kebutuhan ke relasi

Kategori mengelompokkan produk. Order mempunyai banyak rincian, dan produk yang sama bisa muncul pada banyak order. order_items menghubungkan order dengan produk sambil menyimpan quantity, price dan subtotal. Menyimpan snapshot harga membuat order lama tetap memakai harga saat transaksi.

| Tabel                   | Fungsi                                                                      |
| ----------------------- | --------------------------------------------------------------------------- |
| categories              | Nama dan slug kategori                                                      |
| products                | Katalog, harga, saldo stok, station                                         |
| stock_movements         | Catatan perubahan stok melalui layanan terkait                              |
| orders                  | Header, nomor pesanan, nama, meja, total, status operasional dan pembayaran |
| order_items             | Produk, jumlah dan harga pada order                                         |
| payments                | Pembayaran dan identitas sesi/provider                                      |
| restaurant_tables       | Meja yang dipakai untuk QR                                                  |
| payment_method_settings | Opsi pembayaran pelanggan dan kasir                                         |
| users                   | Data login staf yang dibaca auth service                                    |

DDL users belum tersedia pada migration repo. Kebutuhan setup-nya dijelaskan pada [panduan setup](../SETUP.md). Kamus data pada SDD memakai beberapa nama berbeda. [Peta perbedaan dokumen](../KESESUAIAN_DOKUMEN.md)

## Buat tiga tabel latihan

SQL ini contoh belajar. Gunakan database latihan untuk mencoba perubahan dan penghapusan data.

```sql
create schema if not exists latihan_dom;

create table latihan_dom.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table latihan_dom.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references latihan_dom.categories(id),
  name text not null,
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0)
);

create table latihan_dom.order_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references latihan_dom.products(id),
  quantity integer not null check (quantity > 0),
  price integer not null check (price >= 0),
  subtotal integer not null check (subtotal = quantity * price)
);
```

Contoh tiga tabel ini menyederhanakan relasi untuk latihan. order_items produksi juga memiliki order_id yang merujuk orders.id.

| SQL         | Arti                                           |
| ----------- | ---------------------------------------------- |
| PRIMARY KEY | Identitas unik, wajib terisi                   |
| REFERENCES  | Nilai harus merujuk record induk yang tersedia |
| NOT NULL    | Kolom wajib terisi                             |
| UNIQUE      | Mencegah duplikasi nilai                       |
| DEFAULT     | Nilai ketika kolom tidak diberikan saat INSERT |
| CHECK       | Aturan nilai yang diperiksa database           |
| INTEGER     | Bilangan bulat seperti harga rupiah            |
| TIMESTAMPTZ | Titik waktu yang dapat ditampilkan sesuai zona |
| UUID        | Pengenal yang dapat dibuat secara acak         |

Latihan menambah constraint untuk memperlihatkan desain integritas. Bandingkan dengan [DDL produk asli](../../supabase/migrations/001_product_module.sql) dan [DDL order asli](../../supabase/migrations/order-migration.sql). Beberapa FK pada baseline asli mengizinkan null.

## CRUD dan JOIN

```sql
insert into latihan_dom.categories(name) values ('Kopi');

insert into latihan_dom.products(category_id, name, price, stock)
select id, 'Iced Latte', 28000, 10
from latihan_dom.categories where name = 'Kopi';

select p.name, c.name as category, p.stock
from latihan_dom.products p
join latihan_dom.categories c on c.id = p.category_id;

update latihan_dom.products
set stock = stock - 2
where name = 'Iced Latte' and stock >= 2
returning name, stock;
```

Saldo hasil latihan menjadi 8. WHERE membatasi record yang diproses. Tanpa WHERE, UPDATE dapat mengubah semua record.

DELETE menghapus record. Jika FK masih merujuknya, PostgreSQL mengikuti aturan relasi seperti menolak penghapusan atau menjalankan cascade. Cascade detail order tidak otomatis memulihkan stok.

## Perubahan struktur dan index

```sql
alter table latihan_dom.products add column description text;
create index latihan_products_category_idx
on latihan_dom.products(category_id);
```

ALTER mengubah struktur. Index mempercepat pencarian tertentu dan menambah biaya penulisan serta ruang penyimpanan. PK dan UNIQUE juga didukung index PostgreSQL. Migration menyimpan perubahan struktur dalam file berversi, seed memberi data awal. [Urutan migration](../SETUP.md#database-supabase)

## Transaksi, konkurensi dan RPC

RPC create_order_with_items menjalankan perubahan order, rincian, payment dan stok dalam satu transaksi PostgreSQL. Jika validasi salah satu item gagal, perubahan dalam fungsi tersebut dibatalkan. FOR UPDATE mengunci baris produk selama transaksi, sehingga transaksi lain yang membutuhkan lock tersebut harus menunggu.

Contoh ilustrasi, stok tinggal satu dan dua pelanggan memesan masing-masing satu. Setelah transaksi pertama berhasil mengambil stok, transaksi kedua membaca kondisi yang sudah berubah saat memperoleh lock dan gagal memenuhi jumlah yang dibutuhkan.

Stok berubah pada products.stock. Stok bahan baku, resep, pemasok dan transfer antar-cabang belum merupakan domain inventaris Dom saat ini. [RPC checkout](../../supabase/migrations/20261029143000_xendit_gateway.sql)

## Latihan

Buat rancangan orders dan order_items dengan FK. Jelaskan mengapa total pada browser perlu dihitung ulang server. Prediksi saldo jika transaksi dua item gagal karena salah satu produk habis. Jawaban ada pada latihan D.


## Pembaruan implementasi 14 Desember 2026

Status yang berlaku ada pada [CURRENT_STATUS.md](../CURRENT_STATUS.md). Reaktivasi produk, informasi rekening satu simpan, halaman privasi, histori stok/pengguna/order/rekonsiliasi berhalaman dan keputusan admin kini mempunyai jalur software. Catatan keputusan tidak memindahkan dana atau mengubah stok; Midtrans tetap sandbox. Panduan operasional dan batas bukti ada pada [OPERATIONS_RUNBOOK.md](../OPERATIONS_RUNBOOK.md) dan [EXECUTION_20261214.md](../EXECUTION_20261214.md). Jangan membaca status pending historis sebagai hasil terkini.
