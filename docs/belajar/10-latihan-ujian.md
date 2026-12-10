# 10 Latihan ujian dan jawaban

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

Gunakan latihan ini untuk diskusi berpasangan. Satu anggota mengajukan pertanyaan, anggota lain menunjukkan berkas atau menjelaskan hasil. Jawaban di bawah merupakan acuan belajar.

## A Peta kode

**Soal.** Tunjukkan UI keranjang, state, endpoint order dan SQL checkout.

**Jawaban.** CartPage.tsx menampilkan keranjang. src/stores/cart.tsx mengelola state. POST pada src/app/api/orders/route.ts menangani request. create_order_with_items pada migration Xendit mengerjakan transaksi. Urutan lengkap ada pada [bab 06](06-alur-checkout.md).

## B JavaScript

**Soal.** Hitung 2 × 15000 + 1 × 22000 menggunakan array.

```js
const items = [
  { price: 15000, quantity: 2 },
  { price: 22000, quantity: 1 },
];
const total = items
  .map((x) => x.price * x.quantity)
  .reduce((sum, value) => sum + value, 0);
console.log(total); // 52000
```

**Jawaban lanjutan.** fetch tidak otomatis melempar error untuk setiap HTTP 4xx/5xx. response.ok membantu membedakan hasil HTTP sukses dari kegagalan, lalu kode dapat melempar Error untuk ditangani UI.

## C TypeScript

**Soal.** Buat tipe produk untuk latihan.

```ts
type ProductExercise = {
  id: string;
  name: string;
  price: number;
  stock: number;
  station: "kitchen" | "bar" | null;
};
```

**Jawaban lanjutan.** TypeScript memeriksa kode sebelum runtime. JSON request tetap perlu pemeriksaan runtime. Menulis as ProductExercise tidak memvalidasi payload.

## D Database

**Soal.** Buat rancangan header dan rincian pesanan.

```sql
create table latihan_dom.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  total_amount integer not null default 0
);

create table latihan_dom.order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references latihan_dom.orders(id) on delete cascade,
  product_id uuid not null references latihan_dom.products(id),
  quantity integer not null check (quantity > 0),
  price integer not null check (price >= 0)
);
```

**Jawaban lanjutan.** Harga total browser dapat dimodifikasi, maka nominal resmi dihitung dari database. Jika salah satu produk habis dan fungsi checkout melempar exception, perubahan dalam transaksi RPC tersebut dibatalkan. Perhatikan batasnya pada transaksi lokal SQL.

## E React dan halaman

**Soal.** Mengapa state keranjang ada di client dan menu page dapat async?

**Jawaban.** Keranjang merespons klik, menyimpan state dan berinteraksi dengan localStorage browser. Menu page mengambil data server lalu mengirim props ke komponen UI. Cari pemanggilan createOrder pada CheckoutPage untuk handler checkout, dan useEffect pada OrderTrackingClient untuk subscription.

## F Telusuri transaksi

**Soal.** Jelaskan UI → service → API → SQL untuk checkout.

**Jawaban.** UI mengambil input dan state keranjang. Service mengubah payload menjadi JSON request. API memeriksa input dan hak sumber order. SQL mengunci produk, menghitung harga serta menulis order, item, stok dan payment. Masing-masing mempunyai output untuk tahap berikutnya.

## G Keamanan

**Soal.** Kasir sudah login dan mencoba menyimpan pengaturan pembayaran.

**Jawaban.** Autentikasi dapat berhasil karena identitas kasir valid. Endpoint pengaturan tetap memeriksa role admin dan menolak role lain. Keberhasilan login tidak memberikan seluruh hak akses.

## H Pembayaran dan Realtime

**Soal.** Pembayaran berhasil pada provider, browser sesaat masih menampilkan verifikasi.

**Jawaban.** Browser return dan webhook adalah dua request berbeda yang dapat tiba pada waktu berbeda. Backend perlu memeriksa pembayaran lalu menyimpan hasil, setelah itu browser memperoleh kondisi terbaru melalui mekanisme tracking.

```mermaid
sequenceDiagram
    participant B as Browser
    participant X as Xendit
    participant A as Next.js API
    participant D as Supabase
    X-->>B: Arahkan ke halaman return/status
    X->>A: Webhook pembayaran
    A->>X: Ambil dan verifikasi sesi
    A->>D: RPC status pembayaran
    D-->>B: Perubahan orders melalui Realtime
```

Urutan return dan webhook pada gambar hanya ilustrasi. Keduanya dapat saling mendahului.

## I Arsitektur

**Soal.** Siapa mengirim webhook dan di mana schema dibuat?

**Jawaban.** Xendit mengirim webhook ke endpoint Next.js yang dapat dijangkau publik. Skema dicatat pada berkas migration repo dan dijalankan di PostgreSQL Supabase. Alur aplikasi terdapat pada [diagram bab 09](09-arsitektur-deployment.md).

## Pertanyaan dosen yang perlu dipersiapkan

| Pertanyaan                                   | Jawaban yang perlu ditunjukkan                                                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Mana UI pada rancangan ini?                  | URL, page.tsx, komponen dan handler. Gunakan [peta SDD](../KESESUAIAN_DOKUMEN.md).                                               |
| Mengapa order_items ada?                     | Satu order memiliki banyak produk dan tiap detail menyimpan jumlah serta snapshot harga.                                         |
| Mengapa harga lama tetap?                    | order_items.price merekam harga saat transaksi. Nama produk belum memiliki snapshot pada DDL yang diperiksa.                     |
| Mana kode yang mengurangi stok?              | create_order_with_items pada migration Xendit.                                                                                   |
| Apakah semua stok masuk stock_movements?     | Ikuti jalur penulisannya. Checkout mengubah products.stock dan jangan mengklaim pencatatan movement otomatis tanpa kode terkait. |
| Mana login Google pada SDD?                  | Dokumen masih memakai rancangan Google, sedangkan implementasi memakai email/password dan sesi custom.                           |
| Mana Midtrans?                               | Implementasi aktif yang dipelajari memakai Xendit. Tunjukkan helper dan endpoint Xendit.                                         |
| Apakah Kitchen dan Bar punya status sendiri? | UI menyaring item stasiun, tetapi status operasional masih pada satu order.                                                      |
| Mana pengelolaan user?                       | Route /admin/users belum tersedia meskipun dirancang pada SDD.                                                                   |
| Apakah laporan tanggal sudah bekerja?        | Input tanggal Reports belum terhubung ke filter query pada halaman tersebut.                                                     |

## Praktik kelompok selama dua jam

| Waktu         | Kegiatan                                                                              |
| ------------- | ------------------------------------------------------------------------------------- |
| 0–20 menit    | Gambar tabel kategori, produk, order, rincian dan pembayaran. Tandai PK/FK.           |
| 20–40 menit   | Kerjakan contoh SQL dan JavaScript memakai data latihan.                              |
| 40–65 menit   | Buka page, komponen, service, API dan RPC checkout berurutan.                         |
| 65–85 menit   | Satu orang mendemokan menu, keranjang dan tracking. Anggota lain menunjukkan file UI. |
| 85–105 menit  | Jelaskan login, role, pembayaran dan Realtime dari diagram.                           |
| 105–120 menit | Tanya jawab dan catat jawaban yang belum bisa ditunjukkan ke kode.                    |

## Checklist pemahaman pribadi

- [ ] Saya dapat menjelaskan perbedaan PK, FK, UNIQUE dan CHECK.
- [ ] Saya dapat menulis SELECT JOIN serta UPDATE dengan WHERE.
- [ ] Saya memahami object, array, map, async dan penanganan error.
- [ ] Saya dapat membedakan type checking dan validasi runtime.
- [ ] Saya dapat menemukan komponen dari URL dan teks tombol.
- [ ] Saya dapat mengikuti checkout sampai SQL.
- [ ] Saya memahami status pembayaran dan status order.
- [ ] Saya dapat menjelaskan perbedaan dokumen dengan implementasi.
