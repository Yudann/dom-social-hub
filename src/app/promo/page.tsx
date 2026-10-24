import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Percent, Utensils } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { InstagramIcon } from "@hugeicons/core-free-icons";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";
import { siteConfig } from "@/lib/site";

export default function PromoPage() {
  return (
    <main className="min-h-screen bg-brand-paper px-5 pb-32 pt-8 text-brand-dark sm:px-6 sm:pt-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-2 rounded-full text-sm font-semibold text-brand-red transition hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke beranda
        </Link>

        <header className="mt-7">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-blush text-brand-red">
            <Percent className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-[-0.04em] text-brand-ink sm:text-4xl">Promo Dom</h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-neutral-600">
            Kabar promo dan menu spesial Dom Social Hub akan dibagikan di sini.
          </p>
        </header>

        <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:p-6" aria-labelledby="no-active-promo">
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-paper text-brand-ink">
              <Utensils className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="no-active-promo" className="text-base font-bold text-brand-ink">Belum ada promo aktif</h2>
              <p className="mt-1 text-sm leading-6 text-neutral-600">
                Untuk saat ini belum ada promo yang diumumkan. Cek kembali nanti atau ikuti Instagram Dom untuk kabar terbaru.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <a
              href={siteConfig.socials.instagram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-red px-5 text-sm font-bold text-white transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
            >
              <HugeiconsIcon icon={InstagramIcon} size={16} aria-hidden="true" />
              Instagram Dom <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <Link
              href="/menu"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-brand-silver px-5 text-sm font-bold text-brand-ink transition hover:border-brand-red hover:text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
            >
              Lihat menu
            </Link>
          </div>
        </section>
      </div>
      <CustomerBottomNav />
    </main>
  );
}
