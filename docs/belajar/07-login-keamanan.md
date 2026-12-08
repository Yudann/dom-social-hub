# 07 Login, sesi, role dan akses database

## Tujuan

Bisa menjelaskan identitas pengguna, masa sesi dan tempat pemeriksaan hak akses.

## Alur login staf yang ada

1. Pengguna mengisi email dan password pada /login.
2. POST /api/auth/login memanggil loginService.
3. Service mencari users berdasarkan email dan password.
4. Server membuat token dengan createSessionToken.
5. Cookie session dikirim dengan HttpOnly, SameSite=Lax, Secure ketika production, dan maxAge 24 jam.
6. Request berikutnya membawa cookie. Server memverifikasi tanda tangan untuk membaca identitas staf.

[Login API](../../src/app/api/auth/login/route.ts) · [Auth service](../../src/services/auth.service.ts) · [Session token](../../src/lib/session-token.ts)

Implementasi tersebut membandingkan kolom password secara langsung. Untuk pertanyaan ujian, jelaskan keadaan kode dan kebutuhan peningkatan ke hash/provider autentikasi. Hash password adalah proses menyimpan representasi satu arah yang diverifikasi dengan algoritme yang sesuai. HMAC pada token sesi memiliki tujuan lain, yaitu memeriksa keutuhan payload yang ditandatangani menggunakan secret server.

Token sesi saat ini terdiri dari payload base64url dan tanda tangan. Payload dapat dibaca jika token diketahui. Tanda tangan mendeteksi perubahan tanpa secret. Verifier tidak membaca klaim expiry dari payload, sehingga angka 24 jam berasal dari pengaturan cookie. Supabase Auth/Google yang ada pada SDD merupakan rancangan berbeda dari login yang ditemukan.

## Autentikasi dan otorisasi

Autentikasi menjawab siapa pengguna. Otorisasi menjawab aksi yang diizinkan untuk identitas tersebut.

| Aksi | Pemeriksaan nyata |
| --- | --- |
| Buka halaman staf | proxy.ts memeriksa cookie, tanda tangan, path dan role |
| Buat order customer | Terbuka sesuai validasi payload dan opsi pembayaran |
| Buat order POS | Route order memerlukan cashier/admin |
| Perbarui status order | Route status memerlukan salah satu role staf |
| Konfirmasi pembayaran manual | Route memerlukan cashier/admin |
| Simpan pengaturan pembayaran | Route admin memerlukan admin |

[Proxy halaman](../../src/proxy.ts) · [API status](../../src/app/api/orders/%5Bid%5D/status/route.ts) · [Konfirmasi manual](../../src/app/api/payments/manual-confirm/route.ts) · [Pengaturan pembayaran](../../src/app/api/admin/payment-settings/route.ts)

Kitchen dan Bar hanya diperbolehkan maju ke tahap berikutnya pada API status. Pembagian item stasiun di UI tidak boleh disamakan dengan pemeriksaan kepemilikan item per stasiun pada endpoint. Baca guard aktual sebelum menjelaskan tingkat pembatasan tersebut.

## RLS, izin tabel dan key

RLS menyaring baris yang dapat diakses suatu role PostgreSQL. GRANT memberi hak operasi pada objek. Keduanya perlu dibaca bersama. Cookie custom aplikasi tidak otomatis berubah menjadi identitas Supabase Auth untuk policy database.

Client server memakai SUPABASE_SERVICE_ROLE_KEY untuk operasi tertentu. Akses istimewa ini membuat guard API penting. Public client Supabase digunakan untuk sebagian operasi lain. Saat menjelaskan keamanan Dom, ikuti akses per fitur dan policy akhir yang diterapkan.

Nama variabel yang perlu dikenali adalah NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY dan AUTH_SESSION_SECRET. Variabel NEXT_PUBLIC_ dapat dibundel untuk browser. Service role key dan secret sesi dipakai di server. [Client server](../../src/lib/supabase-admin.ts) · [Migration payment akhir](../../supabase/migrations/20261029143000_xendit_gateway.sql)

## Latihan

Kasir berhasil login lalu mencoba menyimpan pengaturan pembayaran admin. Apakah autentikasinya sukses, dan apa yang semestinya dilakukan pemeriksaan otorisasi? Jawaban ada pada latihan G.
