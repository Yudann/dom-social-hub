import Link from "next/link";

export default function DummyQRPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl">▦</div>

        <h1 className="mt-4 text-2xl font-bold">QRIS Dummy Payment</h1>

        <p className="mt-3 text-sm text-muted-foreground">
          QR ini hanya digunakan sebagai simulasi pembayaran pada Sistem Informasi Restoran Dapur Ina Aina. QR tidak terhubung dengan transaksi pembayaran asli.
        </p>
        <div className="mt-6 rounded-2xl border border-dashed p-4"><img src="/qris-dummy.png" alt="QRIS Dummy" className="mx-auto h-52 w-52 object-contain" /><p className="mt-3 text-xs text-muted-foreground">Project akademik • Dapur Ina Aina</p></div>

        <Link
          href="/"
          className="mt-6 block rounded-xl bg-black px-5 py-3 text-white"
        >
          Kembali ke Home
        </Link>
      </div>
    </main>
  );
}
