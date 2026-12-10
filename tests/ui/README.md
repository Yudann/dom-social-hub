# Fixture browser katalog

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
