# Fixture browser katalog

## Fixture laporan dan operasional — 11 Desember 2026

`public-check.cjs` dapat dijalankan pada origin aplikasi yang sedang dibuka (tanpa fixture route). Memeriksa pencarian Lemon Tea, overflow 390/1440, cart/localStorage setelah refresh bila produk tersedia, QR invalid dan guard privat. Tidak membuat order. Dijalankan pada WebKit 27.2 dan Firefox 162.0 Windows; engine WebKit tidak sama dengan bukti perangkat Safari/iPhone asli.

Probe baca lokal: `node tests/read-load.mjs` pada production server port 3191, atau set LOAD_TEST_BASE_URL ke origin loopback lain. Script menolak host produksi/non-loopback, mengirim 30 GET bersamaan dan melaporkan statistik. Ini satu burst tanpa user session/checkout/write, bukan penerimaan SRS load 30 pengguna lengkap.

Tambahan `payment-fixture.tsx` → route lokal `qa-payment-local`, `payment-check.cjs`: kegagalan script dan retry, serta empat callback Snap semuanya meminta verifikasi server. Seluruh request provider/API pembayaran diintersep; tidak membuat order/tagihan live. Gunakan dev port 3191, lalu hapus route fixture sebelum build.

`report-fixture.tsx` menggunakan ReportContent asli dengan ringkasan sintetis >10.000 pesanan. `report-check.cjs` memeriksa scope, submit, preset, pagination dan overflow pada 390/1440 piksel. `operations-fixture.tsx` menggunakan OperationsBoard/ReceiptCard/VerifyPaymentButton asli; `operations-check.cjs` mengintersep PATCH/status menjadi 409/503 untuk memeriksa filter paid/station, pager, pemulihan tombol dan struk tunai/QA. Ini bukan bukti API role/OAuth atau suara live.

Untuk reproduksi, pastikan route `src/app/qa-report-local` dan `src/app/qa-operations-local` belum ada, salin fixture masing-masing sebagai page.tsx, jalankan dev port **3191**, lalu Playwright CLI `run-code --filename tests/ui/report-check.cjs` dan `operations-check.cjs`. Tutup browser/server dan hapus hanya dua route fixture tersebut sebelum build/commit/deploy. Keduanya sudah dihapus pada checkpoint ini. Resource 409/503 sengaja berasal dari respons mock; log yang diperiksa tidak menunjukkan hydration error.

Fixture memakai komponen aplikasi asli dengan dua produk sintetis. `catalog-check.cjs` dijalankan melalui Playwright CLI, memeriksa pencarian/kategori/hasil kosong/reset, edit/simpan/batal varian, error/retry toggle, viewport mobile dan desktop. Semua request Supabase saat penulisan diintersep; tidak menguji OAuth atau layanan database live.

Jalankan hanya lokal. Jangan commit/deploy route fixture. Pastikan port 3000 kosong dan route tujuan belum ada. Dari root repository pada PowerShell:

```powershell
New-Item -ItemType Directory src/app/qa-catalog-local
Copy-Item tests/ui/catalog-fixture.tsx src/app/qa-catalog-local/page.tsx
npm run dev -- --hostname 127.0.0.1
```

Terminal kedua:

```powershell
npx --yes --package @playwright/cli playwright-cli -s=dom-catalog open http://127.0.0.1:3000/qa-catalog-local
npx --yes --package @playwright/cli playwright-cli -s=dom-catalog run-code --filename tests/ui/catalog-check.cjs
npx --yes --package @playwright/cli playwright-cli -s=dom-catalog close
```

Tes sengaja mengembalikan satu respons 403 untuk memeriksa pemulihan UI; pesan resource 403 pada console berasal dari mock tersebut. Tidak boleh ada hydration error. Screenshot tersimpan pada `output/playwright/catalog-variant-mobile.png` (diabaikan Git).

Hentikan dev server dengan Ctrl+C, lalu hapus **hanya** fixture ini:

```powershell
Remove-Item -LiteralPath src/app/qa-catalog-local/page.tsx
Remove-Item -LiteralPath src/app/qa-catalog-local
git status --short
npm run typecheck
```

Jangan menyimpulkan CRUD staf live lulus dari fixture ini. RLS diuji terpisah oleh `npm run test:db`; integrasi Google/Storage tetap perlu UAT.
