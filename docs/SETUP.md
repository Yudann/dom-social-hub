# Panduan setup Dom Social Hub

## Persiapan

- Node.js 20.9 atau lebih baru, npm, dan Git.
- Project Supabase dengan akses SQL Editor serta Storage.
- Akun Xendit development untuk mencoba pembayaran online.

Clone repo, jalankan npm ci, lalu salin .env.example menjadi .env.local. Pada macOS/Linux gunakan cp .env.example .env.local. Pada PowerShell gunakan Copy-Item .env.example .env.local.

## Environment

| Variabel | Isi |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Project URL Supabase |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | Anon key project yang sama |
| SUPABASE_SERVICE_ROLE_KEY | Service role key, digunakan backend |
| AUTH_SESSION_SECRET | Nilai acak minimal 32 karakter untuk tanda tangan sesi |
| NEXT_PUBLIC_APP_URL | http://localhost:3000 saat lokal, URL HTTPS aplikasi saat deployment |
| XENDIT_SECRET_KEY | Development Secret API Key untuk sandbox |
| XENDIT_WEBHOOK_TOKEN | Token verifikasi webhook dari Xendit |

Buat secret sesi dengan perintah berikut dan simpan hasilnya di environment server.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Environment server tidak memakai awalan NEXT_PUBLIC_. Simpan nilainya di .env.local dan environment deployment. File contoh hanya berisi nama variabel dan nilai pengganti.

## Database Supabase

Untuk database baru, jalankan isi berkas berikut satu per satu di SQL Editor. Berkas baseline membuat tabel dengan CREATE TABLE biasa. Untuk database yang sudah berisi data, periksa perubahan yang telah diterapkan sebelum menjalankan baseline lagi.

| Urutan | Berkas | Fungsi |
| --- | --- | --- |
| 1 | [001_product_module.sql](../supabase/migrations/001_product_module.sql) | Kategori, produk, stok |
| 2 | [order-migration.sql](../supabase/migrations/order-migration.sql) | Order dan rincian |
| 3 | [002_payment_integrity.sql](../supabase/migrations/002_payment_integrity.sql) | Pembayaran dan kolom order |
| 4 | [003_cashier_realtime.sql](../supabase/migrations/003_cashier_realtime.sql) | Publikasi Realtime orders |
| 5 | [004_hardy_operational_integrity.sql](../supabase/migrations/004_hardy_operational_integrity.sql) | Stasiun produk, meja, index |
| 6 | [005_hardy_foreign_key_indexes.sql](../supabase/migrations/005_hardy_foreign_key_indexes.sql) | Index relasi |
| 7 | [006_hardy_policy_cleanup.sql](../supabase/migrations/006_hardy_policy_cleanup.sql) | Pembersihan policy |
| 8 | [007_hardy_assign_product_stations.sql](../supabase/migrations/007_hardy_assign_product_stations.sql) | Klasifikasi stasiun produk lama |
| 9 | [008_hardy_manage_restaurant_tables.sql](../supabase/migrations/008_hardy_manage_restaurant_tables.sql) | Pengelolaan meja |
| 10 | [20261019174301_payment_method_settings.sql](../supabase/migrations/20261019174301_payment_method_settings.sql) | Pengaturan pembayaran |
| 11 | [20261029143000_xendit_gateway.sql](../supabase/migrations/20261029143000_xendit_gateway.sql) | RPC order dan integrasi Xendit |
| 12 | [20261029180000_payment_choice_cleanup.sql](../supabase/migrations/20261029180000_payment_choice_cleanup.sql) | Opsi pelanggan/kasir dan simpan pengaturan |

Jalankan [product_seed.sql](../supabase/seed/product_seed.sql) satu kali untuk kategori awal. Seed belum mengisi katalog produk lengkap. Tambahkan menu dari /admin/products setelah akun admin tersedia.

### Meja restoran

Migration 004 menyediakan tabel restaurant_tables. Berkas restaurant_tables.sql juga membuat tabel dengan nama sama dan mengisi lima meja. Pada setup di atas, tambahkan meja melalui /admin/tables. Menjalankan kedua CREATE TABLE tersebut berurutan akan menimbulkan konflik tabel yang sudah ada.

### Akun staf pada database baru

Layanan login membaca tabel public.users dengan kolom id, name, email, password, dan role. DDL tabel tersebut belum disertakan dalam migration repo. Pada database baru, lengkapi tabel ini melalui Supabase Table Editor sebelum mencoba login.

| Kolom | Tipe | Aturan dasar |
| --- | --- | --- |
| id | uuid | Primary key, default gen_random_uuid() |
| name | text | Wajib |
| email | text | Wajib dan unik |
| password | text | Wajib, mengikuti implementasi login saat ini |
| role | text | admin, cashier, kitchen, atau bar |

Buat akun dengan kredensial khusus environment latihan melalui Table Editor dan pastikan role sesuai area yang dibuka. Client Supabase yang digunakan auth service memerlukan izin SELECT dan policy RLS untuk jalur login tersebut. Jika izin akses belum dikonfigurasi, minta pengelola database menyiapkan akses yang sesuai sebelum login. Kode yang ada membandingkan password secara langsung. Migrasi ke verifikasi hash atau provider autentikasi diperlukan sebelum deployment produksi yang memuat kredensial nyata.

### Storage dan Realtime

Buat bucket product-images pada Supabase Storage. Gambar produk ditampilkan lewat public URL, sehingga bucket perlu tersedia untuk pembacaan publik. uploadProductImage memakai path products/UUID.webp. Atur izin upload sesuai akses aplikasi. Migration aplikasi belum menyertakan setup bucket dan policy Storage.

Pastikan migration 003 sudah menambahkan orders ke publication supabase_realtime. UI pelanggan, daftar kasir, dan board staf mendengarkan perubahan tabel tersebut. Pastikan policy SELECT orders tetap memungkinkan subscriber yang dipakai aplikasi membaca perubahan.

## Pembayaran dan Xendit

1. Isi development secret key dan webhook token pada environment server.
2. Untuk penerimaan webhook, gunakan deployment HTTPS yang dapat dijangkau Xendit.
3. Pada pengaturan Xendit Payment Session, arahkan event Completed dan Expired ke URL berikut.

```text
https://dom-social.webuildy.id/api/payments/xendit/notification
```

Ganti domain dengan domain deployment sendiri saat menyiapkan salinan aplikasi. Untuk localhost, callback memerlukan URL publik yang meneruskan request ke aplikasi lokal.

4. Login admin, buka /admin/payments, aktifkan minimal satu pilihan pelanggan dan satu metode kasir, lalu klik Simpan perubahan.
5. Bayar sekarang membuka Xendit Payment Session. Bayar di kasir mengikuti konfirmasi kasir. Transfer dan QRIS manual merupakan metode kasir.
6. Coba transaksi sandbox. Setelah pelanggan kembali, status dapat menampilkan verifikasi sampai webhook diproses. Server memvalidasi pembayaran sebelum menyimpan paid.

Jika migrasi gateway lama pernah dipakai, perhatikan pemeriksaan transaksi pending dalam migration Xendit sebelum melanjutkan.

## Menjalankan aplikasi

```bash
npm run dev
```

Buka http://localhost:3000. Untuk production build gunakan npm run build, lalu npm start. Jika port 3000 terpakai, gunakan URL yang ditampilkan development server dan sesuaikan NEXT_PUBLIC_APP_URL.

## Checklist setelah setup

- [ ] Home dan menu bisa membaca kategori serta produk.
- [ ] Akun admin, cashier, kitchen, dan bar masuk ke halaman sesuai role.
- [ ] Admin bisa menambah produk dan mengunggah gambar.
- [ ] QR meja membuka /menu?table=N dan checkout membawa nomor meja.
- [ ] Customer membuat order dan stok produk berkurang sesuai jumlah.
- [ ] Order masuk ke daftar kasir dan board sesuai stasiun produk.
- [ ] Perubahan status terlihat di browser pelanggan tanpa refresh manual.
- [ ] Kasir dapat mengonfirmasi pembayaran manual yang diaktifkan.
- [ ] Transaksi Xendit sandbox memperbarui payment_status melalui webhook.

## Deployment Vercel

Import repository, gunakan konfigurasi Next.js, dan isi environment pada project Vercel. Gunakan URL HTTPS deployment sebagai NEXT_PUBLIC_APP_URL. Setelah mengubah environment, lakukan redeploy dan perbarui URL webhook Xendit. Database, Storage, dan akun staf disiapkan pada project Supabase yang sama dengan environment deployment.

## Mengatasi masalah setup

| Gejala | Pemeriksaan |
| --- | --- |
| Menu kosong | Periksa URL/key Supabase, data products/categories, grant dan policy SELECT. |
| Login gagal | Periksa tabel users, row akun, role, izin SELECT dan AUTH_SESSION_SECRET. |
| Upload gagal | Periksa bucket product-images serta policy upload. |
| Order gagal | Periksa migration Xendit, service role key, stok, dan opsi pembayaran aktif. |
| Status tidak real-time | Periksa publication orders dan akses SELECT subscriber. |
| Pembayaran masih verifikasi | Periksa webhook HTTPS, token callback, environment Xendit dan log route notification. |

Panduan ini mencatat kebutuhan yang terlihat di source code. Konfigurasi dashboard Supabase, Storage, dan Xendit tetap perlu diselesaikan pada environment masing-masing.
