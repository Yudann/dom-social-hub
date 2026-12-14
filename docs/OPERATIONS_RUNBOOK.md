# Panduan operasional dan pemulihan

Status 11 Desember 2026 WIB. Aplikasi produksi tetap memakai Midtrans sandbox. Tidak ada aktivasi uang nyata atau refund otomatis.

## Laporan dan data uji

Dashboard, Reports, dan ringkasan kasir menggunakan `dom_sales_report`, bukan menjumlahkan daftar yang dibatasi 10.000. Agregat menghitung seluruh rentang; rincian laporan admin 50 per halaman. Daftar kasir tetap maksimal 10.000 dengan penjelasan jumlah yang ditampilkan; total/ringkasannya lengkap. Dashboard/Reports default hari WIB saat ini, berdasarkan tanggal **pembuatan** order dan payment_status paid. Ini bukan laporan penerimaan berdasarkan paid_at.

Jenis data default **Operasional** mengecualikan `orders.is_test`. **Uji / sandbox** hanya menampilkan yang ditandai, **Semua** menggabungkannya dan memberi penjelasan. Filter tanggal/preset/pagination mempertahankan scope. Penanda tidak mengubah nominal, pembayaran, item atau stok.

Tiga order cutover yang asal-usulnya sudah dibuktikan ditandai melalui transaksi terpisah setelah migration; dua paid total Rp20.000, satu expired. Tidak menebak transaksi uji dari nama. Histori lain tetap operasional sampai ada bukti dan keputusan pemilik. Reservasi Snap baru memakai `reserve_dom_sandbox_payment` sesudah `midtransConfig` memastikan sandbox; pembukaan/pembuatan sesi dan penandaan berada pada transaksi DB yang sama. Wrapper tidak membuat tagihan tambahan. Jika hasil upstream tidak diketahui, penanda tetap ada dan reservasi dipertahankan.

Pembayaran pending yang dibuat sebelum upgrade ini tidak ditandai otomatis hanya berdasarkan kata Midtrans. Cocokkan referensi dengan provider sandbox dahulu. Untuk QA tunai/POS, catat ID order dan buktinya lalu klasifikasikan melalui SQL Editor LSP oleh pemilik; tidak ada toggle publik/customer untuk mengubah klasifikasi. Jangan memakai nama pelanggan sebagai predicate massal. Jangan menyalin secret ke SQL atau dokumentasi.

## Rekonsiliasi Midtrans

Admin membuka `/admin/reconciliation`. Layar menampilkan maksimal 50 pembayaran Midtrans pending atau requires_review, yang tertua terlebih dahulu, dan jumlah total. Pending normal belum tentu error. Tidak ada Snap token, kredensial, atau tombol reset transaksi pada layar.

1. Buka rincian order, cocokkan referensi provider dan nominal dengan dashboard **Sandbox**.
2. Gunakan **Periksa status provider**. Server mengambil GET status resmi dan menjalankan jalur verifikasi/idempotensi yang sama. Tombol ini tidak membuat Snap token atau sesi kedua.
3. Jika provider belum dapat dihubungi atau referensi belum ditemukan, hasilnya tetap **belum dapat dipastikan**. Jangan menyimpulkan tidak pernah ada tagihan; jangan mengosongkan referensi atau snap_token lewat SQL.
4. Untuk status creating dengan hasil pembuatan sesi tidak diketahui, pengelola harus memastikan keadaan provider sebelum menentukan tindakan lanjutan. Tidak ada reset otomatis pada aplikasi ini. Hubungi dukungan provider bila keadaan tetap tidak pasti.
5. Jika transaksi final failed/expire/cancel/deny terverifikasi, release stok mengikuti satu fungsi idempoten. Membuka order baru adalah jalur retry setelah gagal final; token pending yang masih berlaku digunakan kembali.
6. Jika paid datang setelah stock release, order tetap cancelled dan payment paid + requires_review. Jangan penuhi ulang otomatis. Tentukan pemenuhan/penanganan dana bersama pemilik dan provider. Penanda review tidak hilang hanya karena GET status sukses; tidak ada aksi refund/resolve otomatis yang diklaim.

Histori Xendit tetap dibaca dan webhook legacy dipertahankan; tidak membuat checkout Xendit baru. Jangan hapus pembayaran pending/historis untuk merapikan laporan.

## Kitchen/Bar dan koneksi

Hanya order paid aktif dimuat ke board. Item memakai snapshot station/nama. Order campuran memiliki **satu status order**: Kitchen dan Bar berkoordinasi sebelum menandai siap; tidak ada status per item. Pager merupakan nomor, bukan integrasi alarm fisik.

Setelah aksi berhasil, board membaca ulang server tanpa harus menunggu event. Pada kasir/board, reconnect, online, fokus dan kembali ke tab memicu pembacaan ulang. Selama koneksi event terputus, pembacaan berkala sekitar 5 detik; selama terhubung, pemeriksaan pemulihan sekitar 30 detik. Tab tersembunyi tidak dipoll. Ini mekanisme pemulihan, **bukan bukti SLA event 3 detik**. Pemeriksaan server juga menerapkan kembali role/sesi terkini.

Jika suara tidak terdengar, periksa tombol suara, volume perangkat, izin/autoplay browser, dan interaksi pengguna. Keberadaan file audio tidak membuktikan suara perangkat berhasil diuji. Klik notifikasi kasir membuka detail order langsung agar tidak hilang karena filter tanggal atau scope daftar.

## Checklist pemulihan backup hosted — belum dieksekusi

Snapshot cutover di tmp/backups hanya baris public dan metadata schema/policy/grant. Bukan backup lengkap Auth/Storage, pg_dump atau bukti restore. Jangan unggah snapshot berisi data pribadi/password historis ke Git.

1. Inventarisasi backup platform, retensi, cakupan Auth/Storage, akses pemilik, serta target database terisolasi yang identitasnya sudah dipastikan.
2. Pilih waktu backup dan tujuan pemulihan. Catat RPO/RTO yang disepakati; jangan mengarang angka keberhasilan.
3. Restore ke target terisolasi. Pastikan kredensial gateway/email/webhook tidak mengarah ke operasi nyata; tidak menimpa LSP produksi.
4. Periksa jumlah/relasi data, function/grant/RLS, Storage bucket dan objek, serta pemetaan Auth/profiles. Jangan menganggap restore tabel public memulihkan Google identity/session.
5. Jalankan lint/build/domain/DB regression, kemudian HTTP smoke terhadap aplikasi yang menunjuk target pemulihan. Uji login dan transaksi sandbox hanya setelah target jelas.
6. Cocokkan saldo, ledger, nominal, histori provider dan ownership. Catat data yang hilang atau tidak tercakup.
7. Ukur waktu aktual dan dokumentasikan langkah yang berhasil. Hapus target uji hanya melalui prosedur terpisah yang sudah disetujui; tidak ada penghapusan database untuk menyelesaikan konflik.

## Penerapan migration lanjutan

1. Existing LSP sudah memiliki A/S dan bundle O/M/C serta validasi constraint. Jangan db push buta atau menjalankan ulang baseline.
2. `20261210224412_dom_reporting_test_orders.sql` → LSP server `20261210224937`.
3. Klasifikasi tiga ID QA dilakukan sebagai DML terverifikasi, terpisah dari migration generik. Hash bidang lama orders/payments sebelum/sesudah identik.
4. `20261210225427_dom_sandbox_payment_classification.sql` → LSP server `20261210225509`.
5. Deploy aplikasi yang menggunakan fungsi baru, lalu smoke/health dan pemeriksaan laporan sesuai akses. Tidak ada env baru. Untuk database baru, jalankan baseline + upgrade sesuai SETUP, kemudian kedua migration ini.

DDL bersifat tambahan dan kompatibel dengan kode sebelum batch ini. Bila deploy gagal, jangan hapus kolom/record; pertahankan migration dan lakukan forward fix. Status cutover lama dan batas backup ada pada CUTOVER_20261210.md.


## Kelengkapan operasional — 14 Desember 2026

### Produk dan aset

Di Produk, pilih Status menu Aktif/Nonaktif/Semua. Nonaktifkan menyembunyikan menu publik; Aktifkan menghitung label ketersediaan dari saldo terkini. Varian, saldo dan snapshot transaksi tetap. Stok nonaktif tetap dapat ditelusuri pada halaman stok.

Jika upload berhasil tetapi simpan produk belum pasti, pertahankan form dan ulangi pada form yang sama: unggahan serta UUID create dipakai ulang. Jangan muat ulang lalu langsung membuat produk lagi; periksa katalog lebih dahulu. Aset lama/baru tidak dihapus otomatis karena hasil commit mungkin belum diketahui. WeakMap receipt hanya selama halaman/File hidup; orphan yang ditinggalkan tetap memerlukan inventarisasi manual berdasarkan referensi, bukan penghapusan massal.

MENU_ASSET_REVIEW.csv adalah inventaris 21 menu publik LSP pada saat baca, **bukan persetujuan foto**. Pemilik menandai APPROVED atau REPLACE dan menyertakan aset berizin. Ubah melalui admin, periksa publik, catat tanggal/reviewer; jangan menebak foto dari nama dan jangan menghapus aset historis yang masih direferensikan.

### Pengaturan pembayaran manual

Pembayaran → informasi pembayaran manual: isi bank, pemilik, nomor rekening dan instruksi. Gunakan satu Simpan perubahan untuk detail dan toggle. Transfer aktif membutuhkan rekening lengkap. Informasi rekening adalah informasi pembayaran, bukan tempat server key/secret. Online tetap memakai Snap sandbox.

### Order campuran Kitchen/Bar

1. Kasir memastikan payment_status paid sebelum pekerjaan masuk board. Pending/failed tidak diproses hanya karena status pengerjaan berubah.
2. Kitchen menangani item snapshot kitchen dan Bar item snapshot bar dari order yang sama. Koordinasikan satu penanggung jawab untuk status order.
3. Pending → processing ketika pengerjaan dimulai. Sebelum ready, penanggung jawab memastikan **semua** item di kedua station siap. Jangan menjadikan ready hanya karena satu station selesai.
4. Kasir memeriksa item/meja/pager, menyerahkan keseluruhan, lalu completed. Pager hanya nomor, bukan perintah bunyi perangkat.
5. Jika salah status atau late paid setelah stok dilepas, hentikan pemrosesan otomatis dan hubungi pengelola. Catat penanganan pada Keputusan pesanan; jangan mengalokasikan/memulihkan stok atau membuat pembayaran kedua tanpa pencocokan.

### Keputusan rekonsiliasi dan klasifikasi QA

Admin membuka Rekonsiliasi untuk pending/review/seluruh histori, mencari referensi provider atau UUID order, serta memakai filter umur dan halaman. Link seluruh catatan menuju Keputusan pesanan, juga tersedia di sidebar; masukkan UUID cash/POS/online untuk klasifikasi.

- **Catatan:** hasil pemeriksaan termasuk creating/404/timeout belum pasti. Tulis waktu, kanal pengecekan, hasil dan referensi dukungan; tanpa token/secret/data pribadi.
- **Penanganan review lunas selesai:** hanya setelah pengelola telah menangani pemenuhan/dana di luar aplikasi. Alasan menjelaskan tindakan, kapan dan pihak yang mengonfirmasi; referensi bukti wajib. Ini menutup flag review, tidak refund, mengaktifkan order, menurunkan paid atau mengubah stok.
- **Buka kembali:** untuk pembayaran paid yang perlu diperiksa ulang; histori keputusan terdahulu tetap.
- **Klasifikasi uji/operasional:** admin memberi alasan mengapa cohort berubah. Pengaruhnya pada filter laporan dapat ditelusuri dari snapshot sebelum/sesudah. Midtrans sandbox selalu ditolak jika dimasukkan menjadi operasional.
- Retry permintaan identik memakai request key yang sama selama form hidup; data berbeda memakai key baru. Catatan tersimpan tidak dapat diedit/hapus lewat aplikasi. Seluruh histori berhalaman pada /admin/order-decisions.

Status creating tetap tidak pasti sampai bukti provider/status resmi tersedia. Catatan admin bukan bukti transaksi tidak ada dan tidak membolehkan reset reservasi/tagihan baru. Jalur pemulihan konservatif ini sengaja mempertahankan integritas dana dan stok.

### Pemulihan sintetis

Runner terisolasi kini mengekspor pg_dump custom dan memulihkan ke **database baru**, lalu membandingkan seluruh SQL row digest, index, constraint (pengelompokan boolean dinormalisasi), policies, routine/grant dan table RLS/ACL. Kedua database dipertahankan. Hasil berada pada EXECUTION_20261214.md. Ini tidak menggantikan drill backup hosted yang mencakup Auth sebenarnya dan byte file Storage.
