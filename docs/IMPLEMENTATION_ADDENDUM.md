# Addendum implementasi SRS/SDD v1.0

Versi lanjutan: [PDF addendum v1.1](IMPLEMENTATION_ADDENDUM_v1.1.pdf), 14 Desember 2026. [CURRENT_STATUS.md](CURRENT_STATUS.md) adalah matriks yang berlaku. Teks berikut menyimpan keputusan detail dan histori implementasi.

Tanggal: 10 Desember 2026. Addendum ini menjelaskan implementasi upgrade; PDF sumber tidak diedit. Matriks pelacakan dan hasil uji merupakan bagian terpisah. Keputusan produk mengikuti Dom Social Hub, termasuk warna merah/charcoal/putih pada DESIGN.md, menggantikan palet hijau pada lampiran SDD.

## Pemetaan model tanpa rename fisik

| Rancangan SDD                                        | Implementasi kompatibel                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| cafe_tables                                          | restaurant_tables; QR tetap /menu?table=N; nomor diverifikasi server                                                            |
| stocks.quantity                                      | products.stock; stock_movements mencatat delta/alasan/pelaku                                                                    |
| profiles.full_name                                   | profiles.name; id FK ke auth.users; role nullable + active=false pada akun baru                                                 |
| products.is_available                                | status inactive untuk nonaktif; status ketersediaan diturunkan dari saldo                                                       |
| product_variants.extra_price                         | price_adjustment integer rupiah, active; stok bersama produk dasar                                                              |
| orders.order_code                                    | order_number; kode lama tidak diubah                                                                                            |
| source self_order / pos                              | customer / cashier                                                                                                              |
| orders.table_id                                      | table_number sebagai snapshot teks terverifikasi pada checkout; tidak rename/rekonstruksi FK historis yang tak dapat dibuktikan |
| orders.created_by                                    | FK profiles pada order POS baru; null pada histori                                                                              |
| order_items.unit_price                               | price integer; ditambah product_name, variant_name, station snapshot dan variant_id nullable                                    |
| payments.method/status                               | payment_method/payment_status; provider_status mempertahankan detail expire/deny/cancel                                         |
| expired internal                                     | failed + provider_status=expire; order cancelled, stock_restored_at mengunci release                                            |
| midtrans_order_id                                    | provider_order_id; provider memisahkan Midtrans/Xendit/manual                                                                   |
| snap_token                                           | snap_token; backfill dari midtrans_snap_token jika kolom historis tersedia                                                      |
| recorded_by, cash_received, change_amount            | recorded_by/cash_received disimpan; change_amount dihitung dari nominal diterima − total snapshot                               |
| checkout_order, mark_order_paid, cancel_unpaid_order | create_dom_order, confirm_manual_payment, apply_midtrans_status/release_order_stock                                             |

Tidak ada asumsi bahwa nama produk lama sebelum penggantian dapat dipulihkan. Backfill snapshot memakai master yang tersedia saat upgrade. Status, kode order, pembayaran Xendit, dan storage key historis tetap dapat dibaca. Unique payments.order_id menjaga satu pembayaran per order; migration menolak jika histori ganda perlu direkonsiliasi.

## Identitas dan akses

Google Auth memakai SSR PKCE dan cookie Supabase. getCurrentUser memverifikasi getUser/getClaims, memeriksa session_id masih ada dan belum melewati not_after di auth.sessions, serta membaca profil aktif pada setiap permintaan. RLS memakai pemeriksaan sesi yang sama sehingga token lama setelah logout tidak cukup untuk mengubah data. Supabase Realtime dan Data API memakai role helper privat yang memeriksa identitas Google. Tidak ada role dari user_metadata yang dipercaya.

Profile trigger mengisi nama/email sebagai informasi tampilan; role tetap null dan active=false. Penetapan role melalui RPC server-only setelah admin terverifikasi. Perubahan akses diserialisasi dan admin tidak dapat melepas akses dirinya sendiri. Bootstrap pertama memerlukan SQL Editor pemilik dan UUID Google yang sudah diperiksa.

API sensitif selalu memeriksa role; service-role tetap server-only. CRUD master dari browser memakai sesi Supabase dan RLS admin. Constraint database adalah validasi server untuk penulisan langsung ini. Password/tanda tangan HMAC lama tidak dipakai lagi pada kode upgrade. Akun lama diarsipkan tanpa menghapus transaksi.

## Harga, varian, stok, dan idempotensi

Varian opsional menambah harga produk dasar. Cart memakai kunci produk + varian dan membatasi jumlah gabungan terhadap stok dasar. Harga cart merupakan estimasi; RPC membaca produk/varian aktif dan harga database, mengunci produk secara berurutan, memvalidasi seluruh stok, lalu membuat order/item/payment dan mengurangi saldo dalam satu transaksi.

Admin dapat mengubah nama/tambahan harga varian atau menonaktifkannya tanpa mengubah snapshot transaksi lama. Filter katalog admin menggabungkan pencarian nama/deskripsi/kategori dengan kategori aktual; reset dan jumlah hasil tersedia.

Checkout memiliki request_key dan fingerprint payload server. Replay dengan perangkat/pelaku/payload yang sama mengembalikan order yang sama; payload berbeda ditolak. UI mempertahankan request key pada kegagalan transport. Pemulihan setelah browser ditutup di tengah hasil tidak diketahui tetap perlu memeriksa riwayat/kasir; key UI bukan antrean offline lintas sesi.

Trigger ledger mencatat saldo awal berlabel dan delta berikutnya, termasuk order dan release. Penyesuaian admin menyimpan alasan serta actor_id dan ditolak bila saldo menjadi negatif. Saldo historis tidak dikarang sebagai rangkaian transaksi masa lalu. Produk nonaktif tidak otomatis aktif kembali hanya karena saldo berubah.

Edit katalog hanya mengirim metadata yang diizinkan; saldo/status lama dari form diabaikan. Stok awal hanya diisi saat membuat produk, sedangkan penyesuaian berikutnya melalui halaman stok dengan alasan. Migration O menyelaraskan label available/low_stock/out_of_stock terhadap saldo existing tanpa mengubah saldo atau membuat gerakan stok baru; inactive tetap dipertahankan.

Release hanya melalui release_order_stock, dilindungi lock order dan stock_restored_at. Penghapusan order paid atau berreferensi gateway ditolak. Cancel manual tanpa gateway dan kegagalan final Midtrans menggunakan jalur release yang sama. Pembayaran paid tidak diturunkan oleh event berikutnya.

## Pembayaran

Snap dibatasi sandbox dan QRIS/BCA VA. QRIS memakai enabled_payments other_qris pada Snap; payment_type notifikasi tetap qris. Cutover dan bukti live tercatat pada CUTOVER_20261210.md. Nominal bersumber dari order server; reservasi order/payment diserialisasi sebelum request gateway. Token yang sudah tersimpan digunakan kembali. Callback UI memanggil server status verification dan mengubah UX berdasarkan status tersimpan; callback tidak memanggil update paid.

Webhook memverifikasi signature dengan Signature Secret Key dan mengambil status authoritative melalui GET Status API. Identitas provider dan nominal dicocokkan lagi di RPC. Settlement/capture hanya dianggap sukses jika fraud status menerima atau tidak diberikan provider.

Satu order gagal final dibatalkan dan stok dilepas; retry sesudah itu adalah checkout baru. Sesi yang belum final dibuka dengan token yang sama. Hasil pembuatan sesi yang tidak diketahui tidak dibersihkan otomatis; ini kondisi rekonsiliasi yang sengaja terlihat, bukan celah untuk membuat transaksi aktif kedua.

Paid terlambat setelah release tidak hilang: payment disimpan paid, order tetap cancelled, requires_review=true. Kasir memutuskan pemenuhan/refund dengan pemilik/provider. Aplikasi tidak mengklaim menangani refund otomatis.

Histori Xendit tetap tersimpan, webhook lamanya tetap memverifikasi provider. Audit LSP tidak menemukan Xendit pending saat diperiksa. Semua status harus dicek ulang tepat sebelum cutover.

## Operasional, laporan, dan pelanggan

Kitchen/Bar hanya menampilkan order paid dan item station yang sesuai snapshot. Transisi order pending → processing → ready → completed diserialisasi dan tidak boleh melompat. Kasir/admin juga dapat melanjutkan tahap operasional sebagai keputusan kompatibilitas alur existing; hak ini merupakan perbedaan eksplisit dari SDD 5.4 yang hanya menyebut Kitchen/Bar/admin.

Status campuran tetap **order-level**. Kitchen dan Bar harus mengoordinasikan order campuran; tidak ada klaim bahwa setiap item punya tahap independen. Pager adalah nomor 1–999 yang unik pada order aktif; integrasi alarm fisik tidak termasuk software menurut SRS 5.2.

Dashboard, Reports, dan kasir memakai ringkasan yang sama. Rentang akhir inklusif diubah menjadi awal hari berikutnya dengan offset +07:00. Pendapatan memakai order paid dalam cohort tanggal **created_at**. Ini berbeda dari laporan penerimaan kas berdasarkan paid_at. Tabel penjualan/per-metode dan best sellers memenuhi pilihan grafik atau tabel pada SRS. Filter harian, 7 hari, bulanan dan rentang tersedia; ekspor tetap dikecualikan.

Menu/cart/profil perangkat dan nomor telepon opsional dipertahankan. Nama/telepon tidak dipakai untuk mencari atau membuktikan kepemilikan pesanan. Order customer baru membutuhkan cookie acak HttpOnly yang hash-nya disimpan; order lama tanpa hash tetap memerlukan UUID tak tertebak sebagai capability untuk kompatibilitas. Berbagi link lama berarti membagikan akses baca; setelah cookie perangkat baru dihapus, kasir membantu pelanggan.

Staf memakai Realtime langsung dengan RLS. Pelanggan menerima event orders dari Supabase melalui SSE server setelah pemeriksaan akses; payload hanya id/status/payment_status. Polling 3 detik menjadi pemulihan. Ini perubahan transport dari diagram browser–Realtime langsung pada SDD untuk menghilangkan SELECT publik atas semua order. Satu alur SSE guest processing/completed tanpa reload sudah lulus live pada cutover. Reconnect panjang, sinkronisasi staf dan SLA/latensi tetap belum dinyatakan lulus.

## Kebutuhan nonfungsional yang tetap memerlukan lingkungan nyata

Batas 30 pengguna, response 3 detik, checkout/webhook 5 detik, availability 95%, pemulihan backup, browser Safari/Firefox dan operasi selama jam buka belum terbukti oleh pengujian lokal. Lakukan load test dan UAT pada staging/provider sandbox sebelum produksi.

## Referensi implementasi

- [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs)
- [Supabase Google OAuth](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Midtrans Snap](https://docs.midtrans.com/docs/snap-snap-integration-guide)
- [Midtrans notification](https://docs.midtrans.com/docs/https-notification-webhooks)
- [Midtrans access keys](https://docs.midtrans.com/docs/access-keys)
- Panduan Next.js versi terpasang di node_modules/next/dist/docs; diperiksa kembali setelah upgrade 16.5.1.


## Perluasan v1.1 — 14 Desember 2026

Reaktivasi menggunakan `set_dom_product_active` dengan row lock dan status dari saldo terkini. Simpan rekening/instruksi menggunakan `save_dom_payment_settings`, yang membungkus kontrak toggle lama dalam satu transaksi. Dua fungsi memverifikasi admin aktif dan hanya service_role boleh execute.

`dom_order_decisions` adalah histori khusus rekonsiliasi/klasifikasi, bukan audit trail umum. `record_dom_order_decision` mengambil lock order lalu payment, menyimpan snapshot penanda dan actor_name, serta menolak replay key dengan payload berbeda. UPDATE/DELETE tabel keputusan tidak diberikan kepada service_role, anon, authenticated atau public. RLS aktif tanpa policy browser. resolve memerlukan paid + requires_review + referensi; reopen hanya paid. Tidak ada update nominal, status paid, stok, Snap token atau referensi gateway. Semua Midtrans rilis ini sandbox sehingga classify_operational ditolak.

Daftar staf, order admin/kasir, stock ledger dan rekonsiliasi memakai query server + range 50, urutan timestamp/id. Halaman di luar batas ditangani sebagai kosong dengan total filtered yang benar; error lain tetap ditampilkan. Board paid aktif memakai keyset traversal 500/batch tanpa ceiling lama 10.000. Ini bukan konsistensi snapshot lintas halaman saat data berubah.

Unggahan sukses diingat per File selama form hidup; kegagalan upload boleh diulang, kegagalan DB tidak menghapus file yang mungkin sudah direferensikan. Create mempertahankan UUID pada form dan membaca baris ID yang sama saat hasil insert tidak pasti. Metadata/stock existing tidak ditulis ulang pada recovery. Setelah reload, staf harus memeriksa katalog. Ini pengelolaan hasil parsial, bukan transaksi atomik Storage/DB atau garbage collector.

Kebijakan privasi perangkat tersedia di /account/privacy. Rincian SOP order campuran, unknown creating, keputusan dan klasifikasi pada OPERATIONS_RUNBOOK.md. Target uji restore mencakup SQL sintetis termasuk fixture Auth/Storage metadata, bukan backup layanan hosted lengkap.
