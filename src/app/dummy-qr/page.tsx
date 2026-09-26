import Link from "next/link";

export default function DummyQRPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
        <div className="text-5xl">⚠️</div>

        <h1 className="mt-4 text-2xl font-bold">QRIS Dummy</h1>

        <p className="mt-3 text-sm text-muted-foreground">
          QR ini dibuat sebagai simulasi pembayaran untuk kebutuhan pengembangan
          Sistem Informasi Restoran Dapur Ina Aina.
        </p>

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
