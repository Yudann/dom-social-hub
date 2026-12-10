# Login Google dan keamanan staf

Panduan ini mengikuti kode upgrade 10 Desember 2026. Login password dan token HMAC lama sudah dinonaktifkan pada kode upgrade.

## Alur yang perlu dipahami

1. /login memakai browser client Supabase SSR untuk signInWithOAuth Google dengan callback /auth/callback.
2. Supabase menyimpan PKCE verifier dalam cookie; callback menukar code menjadi sesi.
3. getCurrentUser memverifikasi getUser/getClaims, mencocokkan session_id dengan auth.sessions, lalu membaca profiles. Identitas Google yang sah belum berarti punya hak staf.
4. Profil baru role=null dan active=false. Pemilik membuat admin pertama melalui script bootstrap, lalu admin mengelola staf di /admin/users.
5. proxy memeriksa halaman; handler API memeriksa ulang identitas/role. RLS memeriksa profil aktif dan identitas Google untuk akses Data API/Realtime.
6. Logout memakai Supabase signOut, menghapus cookie sesi lama untuk kompatibilitas, kemudian kembali ke login.

## Peta kode

- src/lib/supabase.ts: browser client.
- src/lib/supabase-server.ts: cookie adapter server.
- src/lib/auth.ts: identitas terverifikasi + profil aktif.
- src/proxy.ts: guard halaman.
- src/app/auth/callback/route.ts: exchange code.
- src/app/api/admin/users/route.ts: GET/PATCH admin.
- manage_staff_access: role valid dan perlindungan admin sendiri.
- supabase/setup/bootstrap_admin.sql: prosedur pemilik, bukan endpoint publik.

public.users dan password lama hanya histori transisi; kode baru tidak membandingkan password. Jangan membaca tabel itu dari browser atau mengimpor role lama tanpa verifikasi Google. user_metadata dapat diedit pengguna sehingga tidak dipakai untuk otorisasi.

## Latihan

Jalankan npm test, npm run test:db, dan saat server aktif npm run test:http. Bedakan pengujian RLS terisolasi dari login Google nyata. Setelah pemilik mengaktifkan provider, uji empat role, akun tanpa role, perubahan/nonaktif role, logout, sesi berakhir dan API role salah.

Panduan konfigurasi lengkap dan status migration live: [SETUP](../SETUP.md). Status uji: [TEST_RESULTS](../TEST_RESULTS.md).
