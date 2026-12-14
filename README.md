# Dom Social Hub

**Status terkini:** [matriks FR/NFR](docs/CURRENT_STATUS.md), [hasil eksekusi 14 Desember](docs/EXECUTION_20261214.md), dan [addendum PDF v1.1](docs/IMPLEMENTATION_ADDENDUM_v1.1.pdf). Catatan bertanggal di bawah mempertahankan histori rilis.

[Peta pekerjaan tersisa dan urutan eksekusi](docs/REMAINING_WORK.md) menjadi daftar tindak lanjut utama; fitur, robustness, skala, dokumentasi dan bukti operasional dipisahkan.

[Kelengkapan fitur dan backlog aktual](docs/FEATURE_BACKLOG.md) membedakan keterbatasan implementasi dari sisa pengujian. Batch pengujian/dokumentasi sudah masuk main; histori checkpoint tetap diberi konteks tanggal.

Pengujian terisolasi: PostgreSQL native multi-backend dan 30 virtual user alur campuran sudah dijalankan tanpa menulis ke produksi. Lihat [hasil dan batas bukti](docs/ISOLATED_LOAD_20261211.md) serta [cara reproduksi](tests/isolated/README.md). Gateway/Auth memakai fixture lokal; hasil bukan klaim SLA layanan hosted.

Pembaruan 11 Desember 2026: laporan memakai agregasi database lengkap dengan rincian berhalaman, filter operasional/uji, dan penandaan Snap sandbox server-side. Halaman admin `/admin/reconciliation` tersedia untuk pemeriksaan status provider tanpa membuat transaksi baru. Lihat [panduan operasional](docs/OPERATIONS_RUNBOOK.md) dan [checkpoint lanjutan](docs/EXECUTION_20261211.md). Seluruh pembayaran tetap sandbox; histori dipertahankan.

Sistem manajemen kafe untuk menu QR, pemesanan tanpa login pelanggan, POS, antrean Kitchen/Bar, stok, staf Google, serta pembayaran Midtrans Snap sandbox.

**Status 10 Desember 2026:** upgrade sudah di-merge ke `main` dan dirilis ke [domain produksi](https://dom-social.webuildy.id/). Google Auth/admin login-logout dikonfirmasi pemilik. Migration O/M/C diterapkan atomik ke LSP; BCA VA dan QRIS **sandbox** diuji dari checkout sampai webhook, tracking dan struk. Ini bukan aktivasi pembayaran uang nyata. Cakupan UAT dan NFR yang belum terbukti tercatat di docs/TEST_RESULTS.md.

- [Setup dan urutan upgrade](docs/SETUP.md)
- [Matriks seluruh FR/NFR dan bukti](docs/KESESUAIAN_DOKUMEN.md)
- [Addendum SDD dan keputusan implementasi](docs/IMPLEMENTATION_ADDENDUM.md)
- [Hasil pemeriksaan](docs/TEST_RESULTS.md)
- [Checkpoint delivery](docs/DELIVERY_CHECKPOINT.md)
- [Materi belajar](docs/belajar/README.md)
- [SRS sumber](docs/SRS_DomSocialHub_v1.0.pdf) dan [SDD sumber](docs/SDD_DomSocialHub_v1.0.pdf). PDF v1.0 dipertahankan sebagai histori; addendum implementasi v1.1 menyediakan revisi yang diberi versi.

## Menjalankan

Gunakan Node.js 24 LTS (pengujian TypeScript langsung membutuhkan Node.js 22.18+), npm, dan project Supabase yang benar.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Isi nilai environment hanya pada file lokal yang diabaikan Git atau dashboard hosting. Ikuti setup database/Auth sebelum menguji fitur staf atau checkout upgrade.

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
# Saat server lokal sedang berjalan:
npm run test:http
```

`test:db` menjalankan PostgreSQL terisolasi melalui PGlite; tidak mengubah database Supabase. Fixture Auth/Storage bukan bukti integrasi layanan sebenarnya.

## Alur dan route

| Pengguna    | Route dan fungsi                                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| Pelanggan   | `/`, `/menu?table=N`, `/menu/[id]`, `/cart`, `/checkout`, `/payment/[id]`, `/orders`, `/orders/[id]`, `/account` |
| Staf        | `/login`, callback `/auth/callback`; role dibaca dari profil aktif                                               |
| Kasir       | `/cashier/billing` untuk POS/varian/pager; `/cashier/orders`, pembayaran manual dan online                       |
| Kitchen/Bar | `/kitchen`, `/bar`; hanya antrean lunas, status order berurutan                                                  |
| Admin       | `/admin/dashboard`, `products`, `categories`, `stocks`, `tables`, `users`, `orders`, `payments`, `reports`       |
| Operasional | `/api/health`                                                                                                    |

## Arsitektur dan aturan utama

Next.js 16.5.1 App Router, React 19.2.8, TypeScript, Tailwind 4, Supabase PostgreSQL/Auth/Storage/Realtime, serta qrcode. `@supabase/ssr` mengelola cookie Auth; PGlite hanya dependency pengujian.

- Google membuktikan identitas; profil database menentukan role dan status aktif. Akun baru tidak mendapat akses staf.
- Harga varian, stok, item snapshot, order dan pembayaran dibuat atomik di `create_dom_order`. Request checkout yang sama dapat diputar ulang tanpa mengurangi stok lagi.
- Browser tidak menetapkan `paid`. Snap callback meminta verifikasi server; webhook memeriksa signature dan status langsung dari Midtrans.
- Pembayaran dan tahap pengerjaan berbeda. Kitchen/Bar melihat order lunas; pengerjaan tetap pada tingkat order sesuai cakupan SRS.
- Nama/telepon lokal membantu autofill, bukan bukti kepemilikan. Pesanan baru memakai cookie perangkat acak HttpOnly; riwayat lama mempertahankan tautan UUID sebagai capability kompatibilitas.
- Staf menerima Realtime langsung dengan RLS. Pelanggan menerima status melalui SSE server yang memverifikasi akses, dengan polling pemulihan 3 detik.
- Dashboard, Reports dan ringkasan kasir memakai definisi pendapatan lunas yang sama dan batas hari WIB.
- Nama migration dan localStorage historis dipertahankan. Xendit lama tetap dapat dibaca; pembuatan sesi baru dihentikan pada kode upgrade.

## Peta kode

| Area                     | Lokasi                                                                                                            |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Auth dan role            | `src/lib/auth.ts`, `supabase-server.ts`, `src/proxy.ts`, `src/app/auth/callback`, `src/app/api/admin/users`       |
| Checkout dan akses order | `src/app/api/orders`, `src/lib/order-server.ts`, `src/lib/order-access.ts`                                        |
| Snap                     | `src/lib/midtrans.ts`, `midtrans-status.ts`, `src/app/api/payments/midtrans`                                      |
| Stok dan varian          | `src/components/admin/StockAdjustment.tsx`, `src/components/product/VariantEditor.tsx`, migration order integrity |
| Laporan                  | `src/lib/reporting.ts`, `src/components/dashboard/ReportView.tsx`                                                 |
| Uji                      | `tests/domain.test.mjs`, `tests/database.mjs`, `tests/http-smoke.mjs`                                             |

Repository: [Yudann/dom-social-hub](https://github.com/Yudann/dom-social-hub). Domain produksi terverifikasi: [dom-social.webuildy.id](https://dom-social.webuildy.id/). Pembayaran online tetap sandbox sampai ada persetujuan dan implementasi produksi tersendiri.
