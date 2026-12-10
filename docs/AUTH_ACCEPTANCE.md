# Penerimaan Google Auth dan akses admin

## Tambahan 11 Desember 2026

Pemilik mengonfirmasi pada domain produksi: role cashier membuka kasir dan menolak admin; kitchen/bar membuka area masing-masing dan menolak area lain; penonaktifan menutup akses halaman dan identitas staf. Ini **OWNER-REPORTED**, bukan browser automation agen. Setelah pemeriksaan LSP belum dapat mencocokkan seluruh perubahan sementara/nama produk QA, pemilik menegaskan lingkungan produksi dan meminta UAT interaktif dihentikan sementara agar pekerjaan lain dilanjutkan. Konfirmasi dicatat, tidak diulang sebagai syarat mengerjakan bagian independen. Expiry alami dan subscription Realtime yang sudah hidup tetap belum dibuktikan oleh tes tersebut.

Checkpoint: 10 Desember 2026. Target Supabase LSP (`ypxnafqbeoilefllmner`), aplikasi upgrade branch `codex/srs-sdd-alignment`, localhost. Kredensial Google hanya pada dashboard provider; tidak dicatat dalam dokumen.

## Bukti yang sudah tersedia

| Pemeriksaan | Hasil dan sumber |
| --- | --- |
| Google provider aktif | PASS: Auth settings LSP |
| Identitas Google dan profil admin aktif | PASS: query metadata LSP; tidak mengubah data |
| Login Google dan membuka /admin/users | PASS: dikonfirmasi pemilik di Incognito |
| Logout menutup akses lalu login ulang | PASS: dikonfirmasi pemilik setelah instruksi logout → /admin/users → login → /api/auth/me |
| API tanpa sesi | PASS: HTTP aktual lokal /api/auth/me 401, /api/admin/users 403 |
| Halaman tanpa sesi | PASS: HTTP aktual lokal /admin/users 307 ke /login?error=session |
| Profil terlindungi | PASS: RLS aktif, anon SELECT ditolak, authenticated UPDATE ditolak |
| Peningkatan role dari browser | PASS: authenticated tidak punya EXECUTE manage_staff_access |
| Validasi sesi | PASS: session RPC tidak boleh dipanggil anon; revoked JWT diuji pada PostgreSQL terisolasi |
| Role tidak valid dan penurunan role admin sendiri | PASS: RPC LSP menolak kedua permintaan dalam transaksi yang di-rollback; tidak ada perubahan akses tersimpan |
| Akun baru dan pergantian role staf | PASS pada fixture PostgreSQL; belum merupakan OAuth akun kedua live |

Pemilik kemudian memberikan screenshot akun Google tanpa akses staf aktif yang ditolak pada halaman login. Ini membuktikan tampilan penolakan akun penguji; tidak dipakai sebagai bukti seluruh transisi role live. Akun penguji dipertahankan sesuai instruksi pemilik.

Bootstrap admin pertama **sudah selesai**. Jangan menjalankan ulang script bootstrap atau memindahkan role dari public.users. Gunakan /admin/users setelah akun staf masuk melalui Google sekali.

## UAT berikutnya bersama pemilik

1. Gunakan akun Google kedua milik penguji. Jika OAuth app masih Testing, tambahkan akun itu pada Google Auth Platform → Audience → Test users.
2. Login di profil browser terpisah. Sebelum pemberian role, aplikasi harus menjelaskan akun belum memiliki akses; /api/auth/me mengembalikan 401 dan halaman staf tidak terbuka.
3. Dari browser admin, muat ulang /admin/users. Pastikan identitas/email penguji tepat; pilih cashier dan aktifkan, lalu Simpan akses serta konfirmasi.
4. Pada browser penguji, login ulang. /cashier boleh dibuka; /admin/users harus ditolak/dialihkan ke login dengan pesan akses. API /api/admin/users tetap 403.
5. Dari admin, nonaktifkan akun penguji. Permintaan berikutnya ke /api/auth/me harus 401 dan halaman staf tidak boleh dibuka. Jangan memakai akun admin sendiri untuk tes penonaktifan.
6. Ulangi kitchen/bar bila akun penguji tersedia. Uji urutan operasional setelah migration O/M/C; akses halaman saja tidak membuktikan data/aksi operasional.
7. Uji sesi kedaluwarsa dan login dibatalkan secara nyata. Jangan memendekkan konfigurasi sesi produksi atau menghapus sesi admin melalui SQL hanya untuk demo.

Catat hasil aktual dan error tanpa cookie/token, bukan sekadar menandai daftar ini selesai.

## Cookie dan ekstensi browser

HTTP 431 berarti header terlalu besar. Pada kejadian awal, request tanpa cookie berhasil sedangkan cookie sintetis 18 KB ditolak; pemilik berhasil di Incognito. Cookie asli tidak dibaca atau diukur. Jika perlu membersihkan browser normal, hapus hanya cookie Auth `sb-*` dan cookie session legacy melalui DevTools Application → Cookies localhost. Pertahankan identitas perangkat pelanggan dan Local Storage.

Atribut bis_skin_checked, bis_register, dan __processed_* pada hydration log mengarah ke ekstensi yang menyisipkan DOM. Uji tanpa ekstensi; jangan menutupi hydration error global dengan suppressHydrationWarning. Jangan membagikan URL callback berisi code, token, cookie atau screenshot secret.

## Penerimaan produksi dan batas berikutnya

Kode baru sudah dirilis dari main ke https://dom-social.webuildy.id setelah persetujuan pemilik. Pemilik mengonfirmasi konfigurasi callback/origin dan login admin → /admin/users → logout yang menutup akses pada HTTPS produksi. Migration O/M/C sudah diterapkan atomik dalam server version 20261210155523; akses anon ke users/orders dan penulisan produk dicabut. Akun Google penguji serta seluruh akun lama tetap disimpan.

HTTP produksi tanpa sesi menolak API/halaman staf. Ini menambah bukti live atas pengujian profil/RLS; tidak membuktikan seluruh aksi CRUD empat role. Alur OAuth akun kedua tanpa akses sudah ditunjukkan pada screenshot pemilik, sedangkan UAT perubahan role/penonaktifan empat role, expiry alami, dan Storage upload masih perlu bukti spesifik.

Redirect aplikasi produksi: https://dom-social.webuildy.id/auth/callback. Callback Google tetap https://ypxnafqbeoilefllmner.supabase.co/auth/v1/callback. Localhost tetap diizinkan untuk pengembangan. Secret Google hanya di dashboard provider; secret Midtrans hanya di environment server.

Advisor terakhir menampilkan INFO RLS tanpa policy untuk customers/payments (payments server-only) dan WARN leaked-password protection disabled. Aplikasi memakai login Google; warning password itu bukan bukti OAuth bocor dan perlu ditinjau jika password Auth akan digunakan. Jangan membuka policy public hanya untuk menghilangkan INFO.

Rujukan aktif: [SETUP](SETUP.md), [hasil pemeriksaan](TEST_RESULTS.md), [matriks SRS/SDD](KESESUAIAN_DOKUMEN.md).
