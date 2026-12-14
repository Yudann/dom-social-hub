> **Pemetaan historis sebelum eksekusi 14 Desember.** Status terkini: [CURRENT_STATUS.md](CURRENT_STATUS.md) dan [hasil batch](EXECUTION_20261214.md). Daftar gap di bawah tidak otomatis masih terbuka.

# Kelengkapan fitur — 14 Desember 2026

Peta lengkap prioritas, dependensi, acceptance criteria, batas skala dan pemisahan sisa pengujian tersedia di [REMAINING_WORK.md](REMAINING_WORK.md). Dokumen ini mempertahankan ringkasan empat gap fitur utama yang dibahas terlebih dahulu.

Pemeriksaan statis pada baseline main `3afcc1c`. Dokumen ini membedakan gap implementasi yang terlihat di kode dari pengujian yang belum dijalankan. Tidak menyatakan setiap pengembangan di bawah sebagai kewajiban baru SRS. Belum ada implementasi fitur tambahan pada checkpoint dokumentasi ini.

## Gap fitur yang dapat ditindaklanjuti

| Prioritas | Area | Yang sudah ada | Gap aktual | Cakupan penyelesaian |
| --- | --- | --- | --- | --- |
| 1 | Produk nonaktif | Tambah/edit/varian dan soft-deactivate | Admin memakai getProducts yang mengecualikan inactive; tidak ada daftar nonaktif atau aksi aktifkan kembali | Query katalog admin terpisah dari publik, filter status, aksi reaktivasi admin dengan validasi saldo/status; snapshot dan histori tetap utuh |
| 2 | Pengaturan pembayaran manual | Toggle metode dan satu tombol simpan; kolom bank/rekening/instruksi sudah dibaca layanan | UI/API penyimpanan baru menerima code/enabled/customer_enabled, belum mengedit informasi rekening/instruksi | Jika metode manual digunakan, sediakan form tervalidasi untuk data tersebut dan jalur simpan admin; tidak mencampur key Midtrans dengan informasi rekening |
| 3 | Privasi pada pengaturan pelanggan | Informasi bahasa tetap Indonesia dan notifikasi otomatis | Baris Privasi pesanan memakai chevron tetapi berupa div tanpa link/aksi | Hubungkan ke penjelasan privasi yang sesuai cookie perangkat dan capability histori lama, atau tampilkan sebagai informasi tanpa isyarat navigasi palsu |
| Lanjutan | Penutupan rekonsiliasi | Daftar pending/requires_review dan verifikasi status authoritative | Tidak ada aksi mencatat keputusan penyelesaian dan menutup review; kasus creating tidak pasti memerlukan SOP eksternal | Rancang keputusan admin dengan pelaku/alasan/bukti dan aturan stok/order yang jelas; jangan otomatis mengubah paid, reset referensi, atau menganggap refund provider tersedia |

Reaktivasi adalah penyempurnaan lifecycle katalog; nonaktifkan yang diwajibkan alur existing sudah tersedia. Pengeditan informasi rekening relevan bila transfer manual dipakai. Penutupan review bukan klaim refund otomatis diwajibkan atau sudah disetujui. Bahasa alternatif dan toggle notifikasi pelanggan tidak dinyatakan sebagai fitur hilang: UI saat ini memang menampilkan pengaturan tetap.

## Bukti kode dan cara melihat gap

1. `/admin/products` memanggil `getProducts` pada `src/services/product.service.ts`. Query mengecualikan `status=inactive`, sedangkan `deleteProductService` mengubah status menjadi inactive. `productMetadataSchema` sengaja membuang patch stock/status agar form metadata tidak menimpa saldo; reaktivasi harus memakai jalur eksplisit, bukan mengembalikan stock/status pada form lama.
2. `src/components/admin/PaymentSettingsClient.tsx` dan `/api/admin/payment-settings` hanya mengirim/menyimpan pilihan metode. `payment-settings.service.ts` sudah membaca bank_name/account_name/account_number/instructions; PaymentInstructionCard dapat membaca informasi transfer historis. QRIS Snap yang berjalan tidak bergantung pada form rekening manual ini.
3. `/account/settings` merender baris Privasi pesanan sebagai div dengan ChevronRight tanpa Link atau handler. Baris tersebut belum menjalankan navigasi.
4. `/admin/reconciliation` merender VerifyPaymentButton dan penjelasan SOP. Tidak ada aksi resolve/review/refund. Batas ini disengaja demi integritas; melengkapinya memerlukan model keputusan, bukan sekadar menyembunyikan badge.

## Fitur inti yang telah diimplementasikan

Google/staf/role, kategori/menu/gambar/varian, ledger dan penyesuaian stok, meja/QR, cart/checkout, POS/tunai/pager, Snap sandbox, antrean paid Kitchen/Bar, tracking/struk/ownership perangkat, notifikasi serta dashboard/laporan sudah memiliki implementasi. Tingkat bukti masing-masing tetap mengikuti TEST_RESULTS dan matriks; kata implemented tidak menyamakan seluruh alur dengan UAT live lengkap.

Gateway uang nyata belum menjadi target: sandbox adalah keputusan produk yang masih berlaku. Status per item, inventory bahan/resep, akun pelanggan lintas perangkat, ekspor laporan dan alarm pager fisik tidak ditambahkan sebagai backlog wajib berdasarkan cakupan yang telah dicatat pada matriks.

## Urutan fitur berikutnya

1. Lengkapi daftar produk nonaktif dan reaktivasi.
2. Lengkapi form informasi pembayaran manual bila digunakan operasional.
3. Selesaikan navigasi/penjelasan privasi pelanggan.
4. Definisikan dan implementasikan penutupan review rekonsiliasi bila pemilik memerlukan penyelesaiannya tercatat di aplikasi.

Restore backup, soak test, latensi hosted/provider, suara dan perangkat fisik merupakan pengujian/kesiapan operasional, bukan daftar modul aplikasi yang belum dibangun. Rujukan: KESESUAIAN_DOKUMEN.md, TEST_RESULTS.md dan OPERATIONS_RUNBOOK.md.
