# Dom Social Hub

Sistem manajemen kafe berbasis web untuk menu digital, pemesanan mandiri lewat QR meja, kasir, antrean Kitchen dan Bar, stok produk, serta pembayaran.

**[Buka aplikasi](https://dom-social.webuildy.id/)** · **[Panduan setup](docs/SETUP.md)** · **[SRS](docs/SRS_DomSocialHub_v1.0.pdf)** · **[SDD](docs/SDD_DomSocialHub_v1.0.pdf)**

## Mulai dari sini

| Keperluan | Bacaan |
| --- | --- |
| Menjalankan project | [Panduan setup](docs/SETUP.md) |
| Memahami kebutuhan | [Software Requirements Specification](docs/SRS_DomSocialHub_v1.0.pdf) |
| Memahami rancangan | [Software Design Document](docs/SDD_DomSocialHub_v1.0.pdf) |
| Belajar database, JavaScript/TypeScript, React dan alur aplikasi | [Modul belajar kelompok](docs/belajar/README.md) |
| Menelusuri implementasi | [Struktur project](#struktur-project) |

SRS versi 1.0 bertanggal 14 Oktober 2026 dan SDD versi 1.0 bertanggal 27 Oktober 2026 merupakan dokumen kebutuhan dan rancangan Kelompok 1. Implementasi berkembang setelah dokumen disusun. Panduan setup dan peta kode menjelaskan kondisi aplikasi yang ada di repo.

## Kesesuaian dokumen

Lihat [peta SRS/SDD ke implementasi](docs/KESESUAIAN_DOKUMEN.md) untuk perbedaan rancangan dengan kode, URL layar, dan lokasi komponen UI yang dapat ditunjukkan saat presentasi.

## Fitur

| Pengguna | Fitur |
| --- | --- |
| Pelanggan | QR meja, cari/filter menu, detail produk, keranjang, checkout tanpa login staf, status order, struk, profil perangkat, dan notifikasi pesanan. |
| Kasir | Billing/POS, pencarian produk, daftar order real-time, notifikasi order pelanggan, dan konfirmasi pembayaran manual. |
| Kitchen dan Bar | Antrean item sesuai stasiun dan pembaruan status order. |
| Admin | Dashboard, produk, kategori, stok, order, meja/QR, pengaturan pembayaran, dan daftar transaksi. |

Pelanggan memilih **Bayar sekarang** untuk menuju halaman pembayaran Xendit atau **Bayar di kasir**, sesuai opsi aktif. Kasir memiliki metode tunai, transfer, dan QRIS manual sesuai konfigurasi.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Web dan API | Next.js 16.3.6 App Router, React 19.2.8, TypeScript |
| UI | Tailwind CSS 4, komponen UI, Lucide dan Hugeicons |
| Data | Supabase PostgreSQL, supabase-js, SQL RPC |
| Real-time dan gambar | Supabase Realtime dan Storage |
| QR dan pembayaran | qrcode dan Xendit Payment Session |
| Deployment | Vercel |

## Instalasi singkat

Siapkan Node.js 20.9 atau lebih baru, npm, Git, dan project Supabase.

```bash
git clone https://github.com/Yudann/dom-social-hub.git
cd dom-social-hub
npm ci
```

Salin konfigurasi pada PowerShell.

```powershell
Copy-Item .env.example .env.local
```

Isi environment, siapkan database, akun staf, dan Storage mengikuti [panduan setup](docs/SETUP.md). Setelah siap, jalankan aplikasi.

```bash
npm run dev
```

Buka [localhost:3000](http://localhost:3000).

## Arsitektur

Client pelanggan dan staf mengakses satu aplikasi Next.js yang berisi modul menu, kasir, operasional, admin, dan API. Halaman, komponen, serta service membagi tanggung jawab antarmuka dan logika aplikasi. Sebagian operasi menggunakan Supabase Data API langsung. Order dan pembayaran penting memakai backend serta RPC PostgreSQL.

```mermaid
flowchart LR
    Browser["Browser pelanggan dan staf"] -->|HTTPS| App["Next.js di Vercel"]
    App -->|Data API dan RPC| DB[("Supabase PostgreSQL")]
    Browser -->|Data API sesuai izin| DB
    DB --> Realtime["Supabase Realtime"]
    Realtime -->|Perubahan orders| Browser
    Browser --> Storage["Supabase Storage"]
    App -->|Payment Session| Xendit
    Xendit -->|Webhook| App
```

RPC create_order_with_items membaca harga dan stok dari database, lalu membuat order, detail, pembayaran, dan perubahan stok dalam satu transaksi. Webhook Xendit memverifikasi pembayaran. Realtime meneruskan perubahan order ke pelanggan dan staf.

## Struktur project

```text
dom-social-hub/
├── docs/                   # Panduan setup, SRS, dan SDD
├── public/                 # Logo dan aset publik
├── src/
│   ├── app/
│   │   ├── admin/          # Dashboard dan pengelolaan kafe
│   │   ├── api/            # Endpoint auth, order, dan pembayaran
│   │   ├── cashier/        # POS, order, dan pembayaran kasir
│   │   ├── kitchen/        # Antrean dapur
│   │   ├── bar/            # Antrean bar
│   │   ├── menu/           # Menu dan detail produk
│   │   ├── orders/         # Riwayat perangkat dan tracking
│   │   └── ...             # Home, cart, checkout, account, payment
│   ├── components/         # UI pelanggan, staf, dan board operasional
│   ├── stores/             # State bersama seperti keranjang
│   ├── hooks/              # Hook aplikasi
│   ├── lib/                # Client Supabase, sesi, dan Xendit
│   ├── services/           # Akses data dan operasi domain
│   ├── types/              # Tipe TypeScript
│   └── proxy.ts            # Kontrol akses halaman staf
├── supabase/
│   ├── migrations/         # Skema, policy, index, dan fungsi SQL
│   └── seed/               # Kategori awal
├── .env.example
└── package.json
```

| Ingin mempelajari | Lokasi awal |
| --- | --- |
| Checkout dan transaksi | [CheckoutPage](src/components/customer/CheckoutPage.tsx), [API order](src/app/api/orders/route.ts), [RPC transaksi](supabase/migrations/20261029143000_xendit_gateway.sql) |
| Kitchen dan Bar | [OperationsBoard](src/components/operations/OperationsBoard.tsx) |
| Pembayaran online | [Xendit helper](src/lib/xendit.ts), [webhook](src/app/api/payments/xendit/notification/route.ts) |
| Login staf | [Auth service](src/services/auth.service.ts), [token sesi](src/lib/session-token.ts), [login API](src/app/api/auth/login/route.ts) |
| Katalog dan stok | [Product service](src/services/product.service.ts), [Stock service](src/services/stock.service.ts) |
| QR meja | [RestaurantTablePage](src/components/table/RestaurantTablePage.tsx) |

## Halaman utama

| URL | Fungsi |
| --- | --- |
| / dan /menu | Home dan menu pelanggan |
| /menu?table=4 | Contoh menu untuk meja 4 |
| /cart dan /checkout | Keranjang dan checkout |
| /orders dan /orders/[id] | Riwayat perangkat dan status order |
| /account | Profil pada perangkat |
| /login | Login staf |
| /cashier dan /cashier/billing | Area kasir dan POS |
| /cashier/orders | Monitoring pesanan |
| /kitchen dan /bar | Antrean operasional |
| /admin/dashboard | Dashboard admin |
| /admin/products, /admin/categories, /admin/stocks | Katalog dan stok |
| /admin/orders, /admin/reports | Pesanan dan daftar transaksi |
| /admin/tables, /admin/payments | Meja/QR dan pembayaran |

## Catatan implementasi

- Login staf memakai tabel users dan cookie sesi aplikasi. Auth service saat ini membandingkan kolom password secara langsung. Penyimpanan dan verifikasi kredensial perlu ditingkatkan sebelum penggunaan produksi.
- Profil dan riwayat pelanggan disimpan pada perangkat. Identitas ini berbeda dari akun pelanggan lintas perangkat.
- Kitchen dan Bar membagi tampilan item menurut stasiun. Status operasional berlaku pada order secara keseluruhan.
- Reports memuat daftar transaksi. Input tanggal pada halaman tersebut belum tersambung ke filter query.
- Seed yang tersedia mengisi kategori awal. Tambahkan produk melalui admin.
- Beberapa nama migration memakai nama historis. Gunakan nama berkas persis sesuai panduan setup.

## Perintah project

```bash
npm run dev      # Development server
npm run build    # Production build
npm start        # Menjalankan production build
npm run lint     # Pemeriksaan ESLint
```
