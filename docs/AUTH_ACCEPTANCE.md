# Penerimaan Google Auth dan akses admin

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

## Batas kesiapan produksi

Auth inti localhost telah melewati penerimaan admin di atas. Ini **belum** pernyataan bahwa aplikasi produksi sudah aman atau sudah memakai Google.

- Kode upgrade belum dipromosikan ke produksi; gunakan aplikasi/branch yang benar.
- Verifikasi domain tujuan. Tambahkan origin domain itu pada Google OAuth client dan URL tepat `https://<domain>/auth/callback` pada Supabase Redirect URLs. Callback Google tetap `https://ypxnafqbeoilefllmner.supabase.co/auth/v1/callback`.
- Jangan mengganti Site URL yang dipakai aplikasi lain tanpa memahami dampaknya pada project LSP bersama. Pakai allowlist eksplisit untuk localhost dan deployment tujuan.
- Grant/policy legacy, termasuk public.users, belum dicabut sebelum cutover. Audit privilege masih menunjukkan SELECT users tersedia bagi anon/authenticated; role profil baru tidak dengan sendirinya mengamankan tabel legacy. Jangan mengklaim hardening produksi selesai sebelum migration C diterapkan dan diverifikasi.
- Cabut legacy grants bersama rollout kode baru dan migration O → M → C pada maintenance window sesuai SETUP. Login password aplikasi lama bergantung pada akses users sehingga pencabutan tersendiri dapat memutus aplikasi lama.
- Sesudah cutover, verifikasi login/logout pada HTTPS, akun tanpa role, setiap role, API, Storage dan Realtime menggunakan akun nyata. Midtrans sandbox tetap memerlukan konfigurasi sendiri.

Rujukan aktif: [SETUP](SETUP.md), [hasil pemeriksaan](TEST_RESULTS.md), [matriks SRS/SDD](KESESUAIAN_DOKUMEN.md).
