# PRD & MASTER PROMPT CODEX

# Final Improvement Roadmap

# Sistem Informasi Restoran Dapur Ina Aina

## 1. Informasi Project

**Project:** Sistem Informasi Restoran Dapur Ina Aina

**Stack Teknologi:**

-   Next.js App Router
-   TypeScript
-   Tailwind CSS
-   shadcn/ui
-   Lucide React
-   Supabase PostgreSQL

**Arsitektur Saat Ini:**

    Page
     |
    Component
     |
    Service.ts
     |
    Supabase Client
     |
    PostgreSQL Database

Dokumen ini digunakan sebagai panduan implementasi final improvement
sebelum sistem dinyatakan selesai.

------------------------------------------------------------------------

# BAGIAN A

# PRODUCT REQUIREMENT DOCUMENT (PRD)

## 1. Latar Belakang

Sistem Informasi Restoran Dapur Ina Aina telah berhasil
mengimplementasikan kebutuhan utama restoran dengan tiga aktor:

1.  Administrator
2.  Customer
3.  Kasir

Fitur utama yang telah tersedia:

-   autentikasi pengguna
-   dashboard administrator
-   pengelolaan produk
-   pengelolaan kategori
-   transaksi customer
-   transaksi kasir
-   pembayaran
-   receipt
-   integrasi Supabase

Namun berdasarkan evaluasi implementasi terbaru, terdapat beberapa
bagian yang masih membutuhkan penyempurnaan agar sistem memiliki alur
bisnis yang lebih lengkap.

Improvement dilakukan dengan prinsip:

-   mempertahankan fitur existing
-   tidak mengubah arsitektur utama
-   tidak membuat fitur di luar kebutuhan
-   memperbaiki bagian yang masih placeholder

------------------------------------------------------------------------

# 2. Tujuan Improvement

Tujuan utama:

1.  Menyempurnakan alur pembayaran customer.
2.  Menambahkan validasi pembayaran kasir.
3.  Membuat halaman stock management.
4.  Menghilangkan penggunaan alert dummy.
5.  Menambahkan sistem feedback pengguna.
6.  Meningkatkan kesiapan sistem untuk demonstrasi dan pengujian.

------------------------------------------------------------------------

# 3. Aturan Implementasi

## 3.1 Pertahankan Struktur Project

Tidak diperbolehkan membuat arsitektur baru.

Tetap gunakan:

    src/app
    src/components
    src/services
    src/lib

Tidak membuat:

-   repository layer baru
-   backend terpisah
-   API baru tanpa kebutuhan

------------------------------------------------------------------------

## 3.2 Analisis Sebelum Modifikasi

Sebelum melakukan coding:

1.  Baca seluruh struktur source.
2.  Mapping halaman.
3.  Mapping component.
4.  Mapping service.
5.  Identifikasi flow existing.

Buat pemetaan:

    Feature
     |
    Current File
     |
    Required Change
     |
    Impact

------------------------------------------------------------------------

# PHASE 1

# Customer Payment Improvement

## Objective

Membuat proses pembayaran customer lebih realistis.

------------------------------------------------------------------------

# 1. QRIS Dummy Payment

## Kondisi Saat Ini

Customer dapat memilih metode pembayaran QRIS, tetapi belum memiliki
informasi pembayaran yang lengkap.

------------------------------------------------------------------------

## Target Implementasi

Ketika customer memilih QRIS:

    Checkout

    ↓

    Payment Page

    ↓

    Pilih QRIS

    ↓

    Tampilkan QR Dummy

    ↓

    Konfirmasi pembayaran

    ↓

    Order Success

------------------------------------------------------------------------

## Komponen yang perlu diperiksa

Kemungkinan lokasi:

    src/app/payment
    src/components/payment
    src/services/payment.service.ts
    src/services/order.service.ts

Developer wajib menyesuaikan dengan struktur source terbaru.

------------------------------------------------------------------------

# 2. Dummy QR Page

Tambahkan halaman:

    /dummy-qr

Halaman harus menjelaskan:

    QRIS Dummy Payment

    QR ini hanya digunakan sebagai simulasi
    pembayaran pada Sistem Informasi Restoran
    Dapur Ina Aina.

    QR tidak terhubung dengan transaksi pembayaran asli.

Tambahkan:

-   tombol kembali ke home
-   tampilan profesional
-   informasi akademik project

------------------------------------------------------------------------

# 3. Update Payment Status Customer

Masalah:

Tombol "Saya Sudah Bayar" hanya melakukan navigasi.

Target:

    Saya Sudah Bayar

    ↓

    Update payment_status

    ↓

    paid

    ↓

    Order Success

Implementasi harus menggunakan service existing.

Tidak boleh langsung query dari component jika project menggunakan
service layer.

------------------------------------------------------------------------

# PHASE 2

# Cashier Payment Improvement

## Objective

Membuat pembayaran kasir memiliki validasi.

------------------------------------------------------------------------

# Masalah Saat Ini

Flow:

    Kasir pilih metode pembayaran

    ↓

    Transaksi langsung selesai

Tidak ada validasi.

------------------------------------------------------------------------

# Target Flow

    Kasir memilih metode pembayaran

    ↓

    Modal konfirmasi pembayaran

    ↓

    Konfirmasi

    ↓

    Update database

    ↓

    Receipt

------------------------------------------------------------------------

# Payment Modal Requirement

Modal wajib menampilkan:

    Konfirmasi Pembayaran

    Metode Pembayaran:
    QRIS

    Total:
    Rp xxx

    [Batalkan]

    [Konfirmasi]

------------------------------------------------------------------------

# Metode Pembayaran

Support:

-   Cash
-   QRIS
-   Transfer

------------------------------------------------------------------------

# PHASE 3

# Stock Management

## Objective

Menghapus halaman placeholder stock.

------------------------------------------------------------------------

# Route

    /admin/stocks

------------------------------------------------------------------------

# Target Tampilan

Contoh:

  Produk        Jumlah Stok   Status
  ------------- ------------- --------------
  Nasi Goreng   20            Available
  Es Teh        5             Low Stock
  Jus Alpukat   0             Out Of Stock

------------------------------------------------------------------------

# Stock Logic

    Stock > 10

    Available


    Stock <= 10

    Low Stock


    Stock = 0

    Out Of Stock

------------------------------------------------------------------------

# UI Requirement

Gunakan warna:

Available: Hijau

Low Stock: Kuning

Out Of Stock: Merah

------------------------------------------------------------------------

# PHASE 4

# Notification System

## Objective

Menghapus seluruh penggunaan alert dan placeholder feedback.

------------------------------------------------------------------------

# Cari seluruh penggunaan:

    alert()
    window.alert()
    confirm()

------------------------------------------------------------------------

# Ganti dengan notification component.

Contoh:

Success:

    ✓ Produk berhasil ditambahkan

Error:

    ✕ Data gagal diproses

------------------------------------------------------------------------

# Area yang wajib dicek:

-   product
-   category
-   order
-   payment
-   stock
-   authentication

------------------------------------------------------------------------

# PHASE 5

# UX Final Polish

## Login Success Notification

Tambahkan feedback:

    Login berhasil.
    Mengalihkan pengguna...

Gunakan:

-   background hijau
-   icon success
-   animasi ringan

------------------------------------------------------------------------

## Empty State

Tambahkan pada halaman kosong:

Contoh:

    Belum ada data tersedia

------------------------------------------------------------------------

# FINAL CHECKLIST

## Customer

-   [ ] QRIS muncul
-   [ ] Dummy QR tersedia
-   [ ] Payment status berubah
-   [ ] Receipt tetap berjalan

## Kasir

-   [ ] Modal pembayaran tersedia
-   [ ] Semua metode pembayaran tervalidasi
-   [ ] Receipt tersedia

## Administrator

-   [ ] Stock page aktif
-   [ ] Status stok tampil
-   [ ] Notification tersedia

## System

-   [ ] Tidak ada alert dummy
-   [ ] Tidak ada placeholder
-   [ ] UI konsisten

------------------------------------------------------------------------

# BAGIAN B

# MASTER PROMPT CODEX

Anda bertindak sebagai Senior Full Stack Engineer.

Tugas Anda adalah melakukan final improvement terhadap project Sistem
Informasi Restoran Dapur Ina Aina berdasarkan PRD ini.

------------------------------------------------------------------------

# RULE WAJIB

## 1. Jangan Langsung Coding

Sebelum perubahan:

-   analisis source
-   mapping file
-   pahami flow existing

------------------------------------------------------------------------

## 2. Jangan Mengarang

Dilarang:

-   membuat fitur yang tidak diminta
-   membuat tabel database baru tanpa alasan
-   mengganti framework
-   melakukan refactor besar

------------------------------------------------------------------------

## 3. Pertahankan Service Layer

Gunakan:

    Component
     |
    Service
     |
    Supabase

------------------------------------------------------------------------

## 4. Prioritas Implementasi

Kerjakan:

1.  Customer payment
2.  Cashier payment
3.  Stock management
4.  Notification
5.  UX polishing

------------------------------------------------------------------------

## 5. Jangan Menjalankan Build Terlebih Dahulu

Jangan jalankan:

    npm run build

sampai seluruh implementasi selesai.

Fokus pada:

-   logic
-   integration
-   consistency

------------------------------------------------------------------------

## 6. Testing Setelah Implementasi

Pastikan:

-   customer flow berjalan
-   cashier flow berjalan
-   admin flow berjalan

------------------------------------------------------------------------

## 7. Output Akhir

Berikan:

1.  Ringkasan perubahan.
2.  File yang berubah.
3.  Fitur yang selesai.
4.  Potensi error.
5.  Cara menjalankan project.

------------------------------------------------------------------------

# FINAL INSTRUCTION

Jangan berhenti pada tahap analisis.

Lakukan implementasi sampai seluruh roadmap selesai.

Pastikan perubahan aman dan tidak merusak fitur existing.
