import Link from "next/link";
import Image from "next/image";
import { QrCode } from "lucide-react";

export default function DummyQRPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-brand-green"><QrCode className="size-8" aria-hidden="true" /></div>

        <h1 className="mt-4 text-2xl font-bold">QRIS Dummy Payment</h1>

        <p className="mt-3 text-sm text-muted-foreground">
          QR ini hanya digunakan sebagai simulasi pembayaran pada Hardy Coffee and Eatery. QR tidak terhubung dengan transaksi pembayaran asli.
        </p>
        <div className="mt-6 rounded-2xl border border-dashed p-4"><Image src="/qris-dummy.png" alt="QRIS Dummy" width={208} height={208} className="mx-auto h-52 w-52 object-contain" /><p className="mt-3 text-xs text-muted-foreground">Hardy Coffee and Eatery • QRIS dummy</p></div>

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
