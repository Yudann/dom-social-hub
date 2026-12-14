"""Build the versioned implementation addendum; requires PyMuPDF (documentation only)."""
from pathlib import Path
import shutil
import fitz
ROOT = Path(__file__).resolve().parents[1]
PAGES = [
("Addendum implementasi v1.1", "Kontrol dokumen dan cakupan", """
<p><b>Dom Social Hub · 14 Desember 2026 WIB</b></p>
<p>Addendum ini mendampingi SRS v1.0 (35 halaman) dan SDD v1.0 (59 halaman). Kedua PDF sumber dipertahankan sebagai histori. Dokumen ini memperbarui pemetaan implementasi, bukan mengesahkan semua pengujian integrasi telah lulus.</p>
<h2>Urutan membaca</h2><p>Gunakan CURRENT_STATUS.md untuk matriks FR/NFR dan batas bukti terbaru. Gunakan EXECUTION_20261214.md untuk hasil rilis, migration dan pengujian. IMPLEMENTATION_ADDENDUM.md menyimpan rincian kompatibilitas.</p>
<h2>Keputusan produk</h2><ul><li>Identitas staf: Google melalui Supabase Auth; pelanggan tetap tanpa login staf.</li><li>Pembayaran online: Midtrans Snap sandbox; histori Xendit tetap dibaca.</li><li>Warna: merah Dom, charcoal, putih dan abu-abu sesuai DESIGN.md.</li><li>Status pengerjaan tetap pada order, termasuk order campuran Kitchen/Bar.</li><li>Pager dicatat sebagai nomor; alarm fisik memerlukan integrasi perangkat.</li></ul>
<h2>Perluasan kelengkapan</h2><p>Reaktivasi menu, informasi rekening manual, halaman privasi, penelusuran histori berhalaman dan keputusan rekonsiliasi melengkapi implementasi. Keputusan rekonsiliasi mencatat penanganan eksternal; tidak mengeksekusi refund.</p>
"""),
("Identitas dan otorisasi", "FR-01 / FR-02 · SDD 3.2.2, 4.2, 5.2.1, 6.3", """
<div class="flow">Google → Supabase Auth → /auth/callback → cookie SSR<br/>Identitas server + sesi aktif → profiles aktif → role → halaman/API/RLS</div>
<h2>Aturan akses</h2><ul><li>Profil baru memiliki role kosong dan akses nonaktif. Metadata browser tidak menentukan hak akses.</li><li>Server memverifikasi identitas, session_id, batas not_after dan profil pada permintaan sensitif.</li><li>Admin mengelola hanya role admin/cashier/kitchen/bar. Jalur perubahan role terverifikasi dan mencegah admin mengunci diri sendiri.</li><li>RLS memeriksa identitas Google, profil serta sesi; service-role hanya di server.</li><li>Daftar staf dicari pada server dan ditampilkan 50 per halaman.</li></ul>
<h2>Kompatibilitas akun</h2><p>Akun public.users lama tidak diubah otomatis menjadi staf Google. Riwayat transaksi dipertahankan. Bootstrap admin pertama dilakukan pemilik project setelah memverifikasi UUID akun Google; tidak diulang pada LSP yang sudah memiliki admin.</p>
<h2>Batas pembuktian</h2><p>Login/logout dan role produksi mempunyai konfirmasi pemilik yang diberi label OWNER-REPORTED. Pengujian fixture sesi kedaluwarsa bukan bukti siklus refresh Google berhari-hari.</p>
"""),
("Pembayaran dan rekonsiliasi", "FR-08 / FR-10 · SDD 5.2.3, 5.3.3, 5.6", """
<div class="flow">Checkout server → lock order/payment → reservasi satu referensi<br/>Snap sandbox → notifikasi/status resmi → verifikasi nominal/identitas<br/>RPC atomik → payment_status → tracking dan struk</div>
<h2>Integritas</h2><ul><li>Nominal berasal dari data server; callback browser meminta verifikasi server.</li><li>Notifikasi diverifikasi dan status authoritative dicocokkan. Paid tidak diturunkan oleh event terlambat.</li><li>Release stok memakai satu jalur dengan stock_restored_at. Late paid setelah release ditandai review tanpa alokasi ulang otomatis.</li><li>Hasil creating yang belum pasti mempertahankan referensi. Timeout/404 bukan izin membuat tagihan baru.</li></ul>
<h2>Keputusan admin</h2><p>dom_order_decisions menyimpan actor, alasan, referensi, snapshot penanda dan waktu. Request key unik membuat retry idempoten. resolve memerlukan review paid dan bukti penanganan; reopen membuka pemeriksaan kembali. Paid, total, status pengerjaan, stok serta referensi gateway tidak diubah.</p>
<p>Klasifikasi QA cash/POS hanya admin dengan alasan. Midtrans sandbox tidak dapat diklasifikasikan menjadi pendapatan operasional. Tidak ada refund otomatis atau aktivasi uang nyata.</p>
"""),
("Data dan migration kompatibel", "SDD 4.2 · model existing dipertahankan", """
<table><tr><th>Model rancangan</th><th>Implementasi</th></tr><tr><td>cafe_tables / stocks</td><td>restaurant_tables / products.stock + stock_movements</td></tr><tr><td>order_code / unit_price</td><td>order_number / order_items.price</td></tr><tr><td>extra_price / profiles.full_name</td><td>price_adjustment / profiles.name</td></tr><tr><td>Expired internal</td><td>failed + provider_status=expire; release idempoten</td></tr><tr><td>Identitas transaksi gateway</td><td>provider, provider_order_id, provider_transaction_id</td></tr></table>
<div class="flow">auth.users → profiles → actor keputusan / perubahan stok<br/>categories → products → product_variants<br/>orders → order_items → snapshot produk/varian/station<br/>orders → payments + dom_order_decisions</div>
<h2>Tambahan rilis 14 Desember</h2><p>20261214091236_dom_admin_workflows: transisi aktif/nonaktif dengan lock dan saldo terkini; simpan toggle serta detail rekening atomik. Payload toggle-only lama tetap kompatibel.</p><p>20261214095000_dom_case_decisions: tabel append-only ber-RLS, index histori/actor dan RPC service-only dengan validasi admin aktif. Tidak ada backfill, penghapusan histori atau rename tabel existing.</p>
<p>Urutan penerapan: workflows → case_decisions → kode baru. Rollback aplikasi mempertahankan schema tambahan; gunakan forward fix untuk kegagalan. Target existing LSP harus dicocokkan, bukan menjalankan ulang baseline.</p>
"""),
("Operasional dan bukti", "FR-03 sampai FR-14 · NFR 4.1–4.4", """
<h2>Katalog, stok, meja dan privasi</h2><p>Admin dapat menemukan produk nonaktif dan mengaktifkannya kembali. Status stok diturunkan dari saldo terkini; transaksi dan varian historis tetap. Ledger memiliki filter produk/tanggal WIB, nama pelaku dan pagination. Produk nonaktif tetap dapat ditelusuri.</p><p>Retry upload memakai hasil unggahan berhasil pada File yang sama. Create produk mempertahankan UUID selama form hidup agar hasil simpan tidak pasti dapat dipulihkan. Tidak ada penghapusan aset otomatis. Setelah reload, periksa katalog sebelum membuat produk baru.</p><p>Form meja menyimpan referensi elemen sebelum await; kegagalan clipboard/QR ditampilkan. Privasi menjelaskan identitas cookie perangkat, profil lokal, histori legacy dan keterbatasan pemulihan.</p>
<h2>Laporan dan antrean</h2><p>Pendapatan adalah total order paid yang dibuat pada periode WIB, bukan sekadar completed atau cashflow paid_at. Scope operasional mengecualikan data uji. Agregasi lengkap dan rincian berhalaman dibedakan. Daftar admin/kasir memakai pencarian server; board mengambil order paid aktif tanpa batas tetap 10.000.</p><p>Pada order campuran, Kitchen dan Bar berkoordinasi sebelum ready; kasir menyelesaikan setelah seluruh item diserahkan. Keputusan pengecualian dicatat pengelola terpisah dari perubahan stok/dana.</p>
<h2>Batas eksternal</h2><p>Kurasi foto perlu aset yang disetujui pemilik. Restore sintetis bukan pemulihan Auth/Storage hosted. Pengukuran SLA, soak, suara/perangkat fisik, Safari asli serta variasi kanal provider mengikuti bukti aktual pada CURRENT_STATUS.md; jangan disimpulkan dari build.</p>
""")]
CSS = """body {font-family: sans-serif; font-size:11pt; line-height:1.45; color:#242426;} h1{font-size:25pt;line-height:1.12;color:#df0024;margin:0 0 8pt;} h2{font-size:13pt;margin:16pt 0 5pt;} p{margin:7pt 0;} .sub{font-size:10pt;color:#666;margin-bottom:18pt;} .flow{padding:13pt;background:#fff0f3;border-left:3pt solid #df0024;margin:12pt 0;line-height:1.6;} li{margin:6pt 0;} table{border-collapse:collapse;width:100%;font-size:10pt;} td,th{border:0.5pt solid #ccc;padding:7pt;text-align:left;} th{background:#fff0f3;}"""
def main():
    out=ROOT/'output/pdf';out.mkdir(parents=True,exist_ok=True)
    temp=ROOT/'tmp/pdfs';temp.mkdir(parents=True,exist_ok=True)
    document=fitz.open()
    for index,(title,subtitle,body) in enumerate(PAGES):
        page=document.new_page(width=595,height=842)
        page.draw_rect(fitz.Rect(40,30,555,34),color=None,fill=(.87,0,.14))
        spare,scale=page.insert_htmlbox(fitz.Rect(40,55,555,784),f'<h1>{title}</h1><p class="sub">{subtitle}</p>'+body,css=CSS,scale_low=1)
        assert spare>=0 and scale==1, f'Content overflow page {index+1}'
        page.insert_text((40,815),'DOM SOCIAL HUB  |  IMPLEMENTATION ADDENDUM v1.1',fontsize=8,color=(.4,.4,.4))
        page.insert_text((530,815),str(index+1),fontsize=8)
    path=out/'IMPLEMENTATION_ADDENDUM_v1.1.pdf'
    document.save(path,garbage=4,deflate=True)
    check=fitz.open(path)
    assert len(check)==len(PAGES)
    for i,page in enumerate(check):
        assert len(page.get_text())>500
        page.get_pixmap(matrix=fitz.Matrix(1,1)).save(temp/f'addendum-{i+1}.png')
    shutil.copyfile(path,ROOT/'docs'/path.name)
    print('Generated and text-checked',len(check),'pages; render review required')
if __name__=='__main__': main()
