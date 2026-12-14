import Link from "next/link";
export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-brand-paper p-5 py-8">
      <article className="mx-auto max-w-2xl space-y-5 rounded-3xl bg-white p-6">
        <Link
          href="/account/settings"
          className="inline-flex min-h-11 items-center font-semibold text-brand-red"
        >
          ← Kembali ke pengaturan
        </Link>
        <h1 className="text-2xl font-bold">Privasi pesanan</h1>
        <p>
          Kamu dapat memesan tanpa akun staf. Nama pelanggan wajib diisi,
          sedangkan nomor telepon opsional. Keduanya membantu pengisian pesanan
          dan tidak digunakan sebagai bukti kepemilikan riwayat.
        </p>
        <h2 className="text-lg font-semibold">Riwayat pada perangkatmu</h2>
        <p>
          Pesanan pelanggan baru memakai identitas perangkat melalui cookie
          HttpOnly. Server menyimpan hash identitas tersebut. Keranjang dan
          profil pengisian tersimpan pada browser perangkatmu.
        </p>
        <p>
          Menghapus cookie atau berpindah perangkat dapat membuat riwayat tidak
          lagi terbuka. Ini tidak menghapus transaksi yang sudah tersimpan.
          Minta bantuan kasir bila membutuhkan pesanan atau struk.
        </p>
        <h2 className="text-lg font-semibold">Tautan pesanan lama</h2>
        <p>
          Sebagian pesanan lama tetap dapat dibuka melalui tautan unik untuk
          kompatibilitas. Berbagi tautan lama dapat memberikan akses baca kepada
          penerimanya; bagikan hanya kepada pihak yang kamu percaya.
        </p>
        <h2 className="text-lg font-semibold">Bantuan pengelola</h2>
        <p>
          Hubungi kasir atau pengelola Dom Social Hub untuk pertanyaan mengenai
          data pesanan. Jangan membagikan cookie, token login, atau kode
          callback Google.
        </p>
      </article>
    </main>
  );
}
