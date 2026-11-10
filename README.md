# Dom Social Hub Management System

Sistem informasi cafe berbasis Next.js untuk mengelola digital menu, QR-based ordering, stok, pesanan, pembayaran, dan operasional Dom Social Hub. Project ini dikembangkan dari existing system dan menggunakan Supabase sebagai database PostgreSQL melalui Data API.

Brand Dom Social Hub memakai merah `#DD091C`, charcoal, putih, cool gray, dan aksen pale red. Aset logo ada di `public/dom-social-hub-logo.png` dan dipakai sebagai logo aplikasi serta metadata ikon.

## Teknologi

- Next.js 16 App Router
- React 19 dan TypeScript
- Tailwind CSS v4
- shadcn/ui dan Lucide React
- Supabase PostgreSQL
- Vercel (deployment)

## Fitur Utama

### Customer

- Melihat menu berdasarkan kategori.
- Home customer mobile-first, shortcut menu, dan favorite products.
- Product detail dan bottom navigation customer.
- Menambahkan produk ke keranjang.
- Checkout tanpa login.
- Memilih pembayaran cash, QRIS, atau transfer.
- Melihat instruksi QRIS dummy.
- Mengonfirmasi pembayaran dan melihat order success/receipt.

### Kasir

- Membuat billing/POS.
- Mencari dan memilih produk.
- Validasi stok serta perhitungan total otomatis.
- Konfirmasi pembayaran melalui modal.
- Mendukung cash, QRIS, dan transfer.
- Mengelola status order: processing, ready, completed.

### Administrator

- Dashboard statistik transaksi.
- CRUD produk dan kategori.
- Manajemen order.
- Laporan transaksi.
- Manajemen stok dengan status Available, Low Stock, dan Out Of Stock.

## Persyaratan

- Node.js 20 atau lebih baru.
- npm 10 atau lebih baru.
- Project Supabase yang dapat diakses melalui Data API.

Cek versi lokal:

```bash
node --version
npm --version
```

## Instalasi Lokal

Untuk menyiapkan Xendit Payment Session setelah setup database, tambahkan
development Secret API Key, webhook verification token, Supabase service-role
key, secret sesi staff, dan URL publik HTTPS ke environment server. Buat
`AUTH_SESSION_SECRET` acak minimal 32 karakter. Jangan gunakan prefix
`NEXT_PUBLIC_` pada secret server.

Atur webhook **Payment Session – Completed** dan **Payment Session – Expired**
di Dashboard Xendit menjadi
`https://<domain-aplikasi>/api/payments/xendit/notification`. Simpan verification
token ke `XENDIT_WEBHOOK_TOKEN`. Setelah transaksi development berhasil
diverifikasi, baru ganti ke Live Secret API Key.

Setelah pelanggan kembali dari Xendit, aplikasi membaca status order yang
disimpan oleh webhook. Pembayaran lunas diarahkan ke `/orders/<id>` untuk
melihat status dan mencetak struk. Jika webhook belum selesai, halaman pesanan
menampilkan proses verifikasi dan memeriksa status kembali. Tautan kembali
dari Xendit sendiri tidak mengubah status pembayaran.

1. Clone repository dan masuk ke folder project:

   ```bash
   git clone https://github.com/Yudann/dapur-ina-aina.git
   cd dapur-ina-aina
   ```

2. Install dependency:

   ```bash
   npm install
   ```

3. Buat file environment:

   ```bash
   copy .env.example .env.local
   ```

   Pada macOS/Linux, gunakan `cp .env.example .env.local`.

4. Isi `.env.local` dengan URL dan anon key dari Supabase:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

   Jangan commit `.env.local`, service-role key, atau secret lain ke repository.

5. Jalankan development server:

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000).

## Setup Database Supabase

Jalankan migration di SQL Editor Supabase secara berurutan:

1. `supabase/migrations/001_product_module.sql`
2. `supabase/migrations/order-migration.sql`
3. `supabase/migrations/restaurant_tables.sql` (opsional untuk meja restoran)
4. `supabase/migrations/002_payment_integrity.sql`
5. `supabase/migrations/003_cashier_realtime.sql`
6. `supabase/seed/product_seed.sql` untuk data menu awal
7. `supabase/migrations/004_hardy_operational_integrity.sql` untuk station produk, index order, dan RLS tabel restoran.
8. `supabase/migrations/005_hardy_foreign_key_indexes.sql` untuk index foreign key operasional.
9. `supabase/migrations/006_hardy_policy_cleanup.sql` untuk menghapus policy SELECT yang redundant.
10. `supabase/migrations/007_hardy_assign_product_stations.sql` untuk mengisi station produk lama berdasarkan kategori.
11. `supabase/migrations/008_hardy_manage_restaurant_tables.sql` untuk CRUD meja dari admin.
12. `supabase/migrations/20261019174301_payment_method_settings.sql` untuk pengaturan metode pembayaran.
13. `supabase/migrations/20261029143000_xendit_gateway.sql` untuk metadata Xendit Payment Session, pembuatan order atomik dengan harga dan stok dari database, serta pembatasan penulisan order dan pembayaran dari browser.
14. `supabase/migrations/20261029180000_payment_choice_cleanup.sql` untuk memisahkan pilihan pembayaran pelanggan dari metode kasir dan menyimpan semua toggle admin secara atomik.

Migration payment melakukan hal berikut:

- Menambahkan kolom order yang dibutuhkan (`source`, `payment_status`, `table_number`, `payment_method`).
- Membuat tabel `payments` bila belum ada.
- Membuat index berdasarkan `order_id`.
- Membuat payment pending untuk order lama yang belum memilikinya.
- Mengaktifkan RLS untuk tabel pembayaran. Status `paid` harus ditulis oleh server setelah konfirmasi kasir atau notifikasi gateway.

Sebelum migration Xendit, tambahkan `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SESSION_SECRET`, `XENDIT_SECRET_KEY`, `XENDIT_WEBHOOK_TOKEN`, dan `NEXT_PUBLIC_APP_URL` ke `.env.local` serta environment deployment. Route server memakai service-role key untuk order, status staff, dan pembayaran; sesi staff ditandatangani dengan `AUTH_SESSION_SECRET`. Atur webhook Xendit ke `/api/payments/xendit/notification`. Jangan kirim atau commit nilai key ke chat maupun repository.

Jika skema Midtrans sebelumnya sempat dijalankan, migration ini memindahkan pengaturan metode Midtrans lama ke Xendit dalam keadaan nonaktif. Migration akan berhenti jika masih ada pembayaran Midtrans berstatus pending; selesaikan atau tunggu transaksi tersebut kedaluwarsa terlebih dahulu.

Jalankan migration nomor 14 sebelum menyimpan pengaturan baru di `/admin/payments`. Checkout tetap memakai pengaturan lama sementara migration belum dijalankan. Pada halaman admin, aktifkan minimal satu pilihan pelanggan dan satu metode kasir, lalu klik **Simpan perubahan**. Pilihan pelanggan adalah **Bayar sekarang** (halaman pembayaran online Xendit) dan **Bayar di kasir**. Transfer dan QRIS manual hanya tersedia pada alur kasir; pembayaran online sandbox tetap memerlukan kunci development Xendit di environment server. Setelah itu uji order sandbox hingga status pembayaran benar-benar berubah menjadi `paid`.

Setelah migration, verifikasi:

```sql
select count(*) from public.payments;

select relrowsecurity
from pg_class
where oid = 'public.payments'::regclass;
```

`relrowsecurity` seharusnya bernilai `true`. Browser hanya boleh membuat payment berstatus pending; update status dan metadata gateway dilakukan oleh route server.

Migration `003_cashier_realtime.sql` menambahkan tabel `orders` ke publication `supabase_realtime` dan menyiapkan policy SELECT agar event order baru dapat diterima oleh akun kasir.

Migration `004_hardy_operational_integrity.sql` menambahkan station opsional pada produk (`kitchen` atau `bar`) agar antrean operasional tidak bergantung pada tebakan nama produk. Produk lama tetap aman karena nilai station boleh `NULL`; dashboard memakai fallback kategori/nama sampai data station dilengkapi.

## Akun Demo

Sistem memiliki role terautentikasi berikut:

| Role | Email demo | Route utama |
| --- | --- | --- |
| Administrator | `admin@dapur.com` | `/admin/dashboard` |
| Kasir | `kasir@dapur.com` | `/cashier` |
| Kitchen Staff | akun dengan role `kitchen` | `/kitchen` |
| Bar Staff | akun dengan role `bar` | `/bar` |

Password demo dibagikan oleh pemilik project untuk kebutuhan pengujian dan tidak boleh digunakan sebagai password production.

Akun kitchen dan bar menggunakan tabel `users` yang sama dengan nilai `role` masing-masing. Kredensialnya perlu dibuat oleh owner/admin di environment Supabase aktif sebelum pengujian.

Customer tidak membutuhkan login dan dapat mengakses `/`.

### QR Self Ordering

QR meja dapat diarahkan ke URL customer dengan query `table`, misalnya:

```text
https://domain-cafe.example/menu?table=12
```

Nomor meja disimpan pada session browser customer dan otomatis dibawa sampai checkout serta disimpan pada kolom `orders.table_number`. Jika URL tidak memiliki parameter meja, checkout diperlakukan sebagai take away/tanpa nomor meja.

## Route Penting

| Route | Kegunaan |
| --- | --- |
| `/` | Menu customer |
| `/splash` | Splash screen Dom Social Hub dengan transisi ke menu |
| `/menu` | Digital menu Dom Social Hub |
| `/menu/[id]` | Detail produk |
| `/cart` | Keranjang customer |
| `/checkout` | Checkout customer |
| `/payment/[id]` | Instruksi pembayaran customer |
| `/dummy-qr` | QRIS dummy akademik |
| `/order-success/[id]` | Konfirmasi order customer |
| `/orders` | Lookup status order customer |
| `/orders/[id]` | Detail/status order |
| `/login` | Login administrator/kasir |
| `/account` | Akun customer |
| `/account/settings` | Pengaturan akun customer |
| `/account/help` | Bantuan dan FAQ customer |
| `/cashier` | Dashboard kasir |
| `/cashier/billing` | POS/billing kasir |
| `/cashier/orders` | Daftar order kasir |
| `/cashier/payment` | Pembayaran kasir |
| `/cashier/payment/success/[id]` | Receipt pembayaran kasir |
| `/kitchen` | Antrean kitchen dan status pengerjaan |
| `/bar` | Antrean minuman dan status pengerjaan |
| `/admin/dashboard` | Dashboard administrator |
| `/admin/products` | Produk |
| `/admin/categories` | Kategori |
| `/admin/orders` | Order administrator |
| `/admin/reports` | Laporan transaksi |
| `/admin/stocks` | Manajemen stok |
| `/admin/tables` | Manajemen meja dan link QR self-order |
| `/api/health` | Health check aplikasi dan koneksi Supabase |

## Struktur Folder

```text
dapur-ina-aina/
├─ public/                 # Asset statis, termasuk qris-dummy.png
├─ supabase/
│  ├─ migrations/          # SQL schema, RLS, index, dan payment integrity
│  └─ seed/                # Data produk awal
├─ src/
│  ├─ app/                 # Route Next.js App Router dan API route
│  ├─ components/          # UI reusable dan feature components
│  │  ├─ customer/         # Menu, cart, checkout, payment customer
│  │  ├─ dashboard/        # Widget dashboard dan chart
│  │  ├─ layout/           # Sidebar, header, dan layout admin
│  │  ├─ order/            # Table, form, receipt, dialog order
│  │  ├─ product/          # CRUD produk dan statistik stok
│  │  ├─ category/         # CRUD kategori
│  │  ├─ operations/       # Board workflow kitchen dan bar
│  │  └─ ui/               # Komponen UI generik
│  ├─ hooks/               # React hooks
│  ├─ lib/                 # Supabase client, auth helper, utility
│  ├─ services/            # Akses data dan business logic Supabase
│  ├─ stores/              # Cart customer dan cart kasir
│  ├─ types/               # TypeScript domain types
│  └─ validation/          # Schema validasi input
├─ .env.example            # Template environment variable
├─ next.config.ts          # Konfigurasi Next.js
├─ package.json            # Script dan dependency
└─ tsconfig.json           # Konfigurasi TypeScript
```

## Arsitektur Data

Project mempertahankan alur sederhana berikut:

```text
Page / Component
        ↓
Service (src/services)
        ↓
Supabase Client (src/lib/supabase.ts)
        ↓
PostgreSQL Supabase
```

Component tidak melakukan query database langsung. Business logic pembuatan order dilakukan satu transaksi melalui fungsi database `create_order_with_items`, sedangkan perubahan status dan pembayaran staff melewati route server.

## Alur Pembayaran

```text
Customer/Kasir memilih produk
        ↓
POST /api/orders → create_order_with_items()
        ↓
Harga dan stok divalidasi/diubah atomik oleh database
Order + order_items + payment pending
        ↓
Pembayaran manual → Kasir mengonfirmasi melalui API server
Pembayaran Xendit → API server membuat Payment Session → Customer membayar di checkout Xendit
        ↓
Webhook bertoken → server cek Status API Xendit → payment_status = paid
        ↓
Order status = processing
        ↓
Dashboard Kitchen/Bar/Kasir/Admin
```

Pembuatan order, pencatatan item, payment pending, dan pengurangan stok berjalan dalam satu transaksi PostgreSQL. Penghapusan order pending mengembalikan stok dalam transaksi yang sama.

## Script Project

```bash
npm run dev       # Development server
npm run lint      # ESLint
npm run build     # Production build
npm run start     # Menjalankan hasil production build
```

Sebelum deployment, jalankan minimal:

```bash
npm run build
```

## Deployment Vercel

Project Vercel lama masih bernama `aina-kitchen`. Repository pengembangan saat ini tersedia di `https://github.com/Yudann/hardi-kopi`; URL dan nama repository tersebut belum diubah sebagai bagian dari rebranding aplikasi.

1. Import `Yudann/hardi-kopi` ke Vercel.
2. Set environment variable berikut pada Project Settings → Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy branch `main`.
4. Pastikan migration Supabase `004` sampai `008` sudah dijalankan sebelum menguji meja, kitchen/bar, dan payment.
5. Uji route publik `/`, `/menu`, `/orders`, lalu uji role staff `/cashier`, `/kitchen`, `/bar`, dan `/admin/tables`.

Remote Git lokal mempertahankan repository lama sebagai `legacy-origin`, sedangkan `origin` menunjuk ke repository pengembangan saat ini.

## Troubleshooting

### Error RLS pada tabel payments

Pastikan `002_payment_integrity.sql` sudah dijalankan dan policy berikut tersedia:

```sql
create policy "public manage payments"
on public.payments
for all
to anon, authenticated
using (true)
with check (true);
```

### Produk tidak tampil

- Pastikan `NEXT_PUBLIC_SUPABASE_URL` dan anon key benar.
- Pastikan project Supabase dalam keadaan aktif dan dapat diakses melalui Data API.
- Pastikan migration product sudah dijalankan.
- Pastikan `product_seed.sql` sudah dijalankan bila database masih kosong.

### Login gagal

- Pastikan row user tersedia pada tabel `users`.
- Pastikan email dan password sesuai data demo.
- Pastikan API route `/api/auth/login` dapat membaca tabel `users`.

### Stok tidak berubah

Perubahan stok dilakukan saat order berhasil dibuat. Periksa policy update pada tabel `products` dan pastikan produk memiliki stok lebih besar dari jumlah yang dipesan.

### Notifikasi realtime tidak muncul

- Pastikan `003_cashier_realtime.sql` sudah dijalankan.
- Pastikan browser tidak memblokir audio; suara dapat diaktifkan melalui tombol speaker pada notification stack.
- Notifikasi hanya dibuat untuk order dengan `source = customer`, bukan order yang dibuat dari POS kasir.

## Status Verifikasi Lokal

Fondasi aplikasi saat ini sudah diverifikasi dengan:

- `npm run build` berhasil.
- Route splash, account, menu, product detail, dan order lookup terdaftar dalam App Router.
- Lint targeted untuk route baru berhasil tanpa error.
- Error boundary customer menampilkan retry saat koneksi database gagal.
- `/orders/[id]` berlangganan perubahan status order secara realtime pada channel order spesifik.

End-to-end runtime terhadap Supabase tetap membutuhkan project yang aktif dan environment variable yang valid.
#   p i k o p i  
 