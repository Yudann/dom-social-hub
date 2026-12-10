# 09 Arsitektur dan menjalankan project

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

## Tujuan

Bisa menggambar komponen utama, menjelaskan lokasinya, dan membaca konfigurasi project.

## Diagram aplikasi

```mermaid
flowchart LR
    Browser["Browser pelanggan dan staf"] -->|HTTPS| Next["Next.js di Vercel"]
    Next -->|Data API dan RPC| DB[("Supabase PostgreSQL")]
    Browser -->|Data API sesuai izin| DB
    Browser --> Storage["Supabase Storage"]
    DB --> RT["Supabase Realtime"]
    RT -->|Subscription| Browser
    Next -->|Payment Session API| X["Xendit"]
    X -->|Webhook HTTPS| Next
```

Client-server menjelaskan permintaan browser dan layanan yang menjawab. Modular monolith menjelaskan UI, service serta API berbagai modul berada dalam satu aplikasi Next.js. Arsitektur berlapis menjelaskan tanggung jawab presentasi, logika dan penyimpanan. Ketiganya menjawab aspek desain yang berbeda.

Beberapa fitur Dom langsung memakai Supabase Data API. Untuk checkout dan pembayaran penting, server menjalankan validasi sebelum RPC. Jangan menggambar semua query sebagai HTTP ke Next.js jika kode fiturnya memakai client Supabase langsung. Diagram panah data perlu mengikuti implementasi per fitur.

## Mengapa memakai struktur ini

Satu codebase memudahkan perubahan fitur yang berbagi produk dan order. PostgreSQL mendukung relasi serta transaksi konsisten. Supabase menyediakan database, Realtime dan Storage yang dikelola sebagai layanan. Xendit menangani proses pembayaran melalui integrasi API.

Jika dibandingkan microservices, aplikasi ini memiliki batas deployment modul internal yang lebih sederhana. Memisahkan modul menjadi layanan terpisah akan membutuhkan pengelolaan komunikasi, deploy dan konsistensi tambahan. Pilihan desain disesuaikan kebutuhan dan skala kafe.

## HTTP, socket, port dan runtime

HTTP mendefinisikan request/response. HTTPS menambahkan perlindungan koneksi. Port standar HTTPS adalah 443. HTTP/1.1 dan HTTP/2 melalui HTTPS menggunakan TCP. HTTP/3 bila dinegosiasikan platform menggunakan QUIC melalui UDP. Repo tidak menetapkan versi protokol yang dipakai koneksi produksi.

Realtime client menggunakan subscription yang dibawa layanan Realtime melalui WebSocket. Kode aplikasi tidak membuka listener socket TCP/UDP sendiri. Vercel menangani proses runtime serta penerimaan request produksi. Jumlah thread/proses aktual perlu diamati dari konfigurasi platform, bukan ditebak dari jumlah route.

Development server biasanya memakai port 3000 dan dapat memilih port lain jika terpakai. Komunikasi Supabase di aplikasi melalui HTTPS Data API/RPC, sehingga jangan menyebut browser mengakses port PostgreSQL 5432 secara langsung.

## Setup lokal

```bash
git clone https://github.com/Yudann/dom-social-hub.git
cd dom-social-hub
npm ci
```

Salin .env.example ke .env.local, lengkapi konfigurasi, siapkan SQL, akun staf dan bucket, lalu jalankan npm run dev. Urutan SQL dan kebutuhan akun yang belum tercakup migration ada dalam [panduan setup](../SETUP.md).

npm run build membuat build produksi, npm start menjalankannya, dan npm run lint memeriksa ESLint. Berkas lock membantu pemasangan versi dependency yang konsisten. Rahasia disimpan pada environment lokal/deployment, bukan pada catatan belajar kelompok.

## Menemukan sumber masalah

- Tampilan tidak muncul, cek page dan komponen, console browser serta log server.
- Request gagal, cek tab Network untuk payload, status dan response.
- Data tidak tersimpan, ikuti service ke API/RPC, periksa constraint serta izin.
- UI tidak terbarui, cek state, dependency effect atau subscription yang digunakan.
- Webhook gagal, cek URL publik HTTPS, token, log notification dan data sesi provider.

GET /api/health menguji query ringan products. HTTP 200 menunjukkan jalur pengecekan tersebut berhasil. Itu belum menguji pembayaran, login atau semua fungsi aplikasi. [Health API](../../src/app/api/health/route.ts)

## Latihan

Gambar browser, aplikasi, PostgreSQL, Storage, Realtime dan Xendit. Tunjukkan komponen yang memulai webhook, dan jelaskan di mana skema dibuat. Jawaban ada pada latihan I.
