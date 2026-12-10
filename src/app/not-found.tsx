import Link from "next/link";
import BrandLogo from "@/components/brand/BrandLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-paper px-4 py-10">
      <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
        <BrandLogo className="mx-auto w-40" />
        <p className="mt-6 text-sm font-semibold text-brand-red">404</p>
        <h1 className="mt-2 text-2xl font-bold">Halaman tidak tersedia</h1>
        <p className="mt-3 text-sm leading-6 text-neutral-600">
          Tautan mungkin salah atau halaman tidak dapat diakses dari perangkat
          ini. Untuk pesanan, gunakan perangkat saat memesan atau minta bantuan
          kasir.
        </p>
        <Link
          href="/menu"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-brand-red px-5 font-semibold text-white focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
        >
          Kembali ke menu
        </Link>
      </section>
    </main>
  );
}
