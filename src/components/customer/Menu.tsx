"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { ArrowUpRight, ChevronRight, ClipboardList, Coffee, MapPin, Percent, Plus, Sparkles, type LucideIcon } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { InstagramIcon, TiktokIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { useCart } from "@/stores/cart";
import { Product } from "@/types/product";
import CustomerBottomNav from "./CustomerBottomNav";
import FloatingCartBar from "./FloatingCartBar";
import BrandLogo from "@/components/brand/BrandLogo";
import CustomerNotifications from "@/components/customer/CustomerNotifications";
import { siteConfig, siteMapUrl } from "@/lib/site";

export default function Menu({ products, tableNumber }: { products: Product[]; tableNumber?: string | null }) {
  const { add, setTableNumber } = useCart();
  const featured = products.filter((product) => product.stock > 0).slice(0, 3);
  const heroProduct = featured[0];
  const shortcuts: { label: string; href: string; Icon: LucideIcon; external?: boolean }[] = [
    { label: "Menu", href: "/menu", Icon: Coffee },
    { label: "Promo", href: "/promo", Icon: Percent },
    { label: "Toko", href: siteMapUrl, Icon: MapPin, external: true },
    { label: "Pesanan", href: "/orders", Icon: ClipboardList },
  ];

  useEffect(() => {
    if (tableNumber) setTableNumber(tableNumber);
  }, [setTableNumber, tableNumber]);

  return (
    <main className="min-h-screen bg-brand-paper px-4 pb-28 pt-7 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-start justify-between">
          <div>
            <BrandLogo className="mb-4 w-24" priority />
            <p className="text-sm text-neutral-500">Halo,</p>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-brand-ink sm:text-3xl">
              Selamat datang!
            </h1>
            <p className="mt-2 max-w-xs text-sm leading-6 text-neutral-500">
              Nikmati hari yang lebih baik dengan kopi favoritmu.
            </p>
          </div>
          <CustomerNotifications />
        </header>

        <section className="relative mt-7 min-h-52 overflow-hidden rounded-[1.75rem] bg-brand-ink p-6 text-white shadow-[0_16px_30px_rgba(0,0,0,0.18)] sm:min-h-60 sm:p-8">
          {heroProduct?.image_url && (
            <Image
              src={heroProduct.image_url}
              alt=""
              width={640}
              height={480}
              unoptimized
              className="absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-55 [mask-image:linear-gradient(to_right,transparent,black_35%)]"
            />
          )}
          <div className="relative z-10 max-w-[14rem]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-red-100">
              <Sparkles className="size-3" /> Featured
            </span>
            <h2 className="mt-4 text-2xl font-bold leading-tight tracking-[-0.03em]">
              Good Coffee
              <br />
              Better Moments
            </h2>
            <Link
              href="/menu"
              prefetch
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-paper px-4 py-2.5 text-sm font-bold text-brand-red transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Lihat Menu <ChevronRight className="size-4" />
            </Link>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-4">
          {shortcuts.map(({ label, href, Icon, external }) => {
            const content = (
              <>
                <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-blush text-xl text-brand-red transition group-hover:-translate-y-0.5 group-hover:bg-white group-hover:shadow-sm">
                  <Icon className="size-6" />
                </span>
                <span className="mt-2 block text-xs font-semibold text-brand-dark">{label}</span>
              </>
            );

            return external ? (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label="Buka lokasi Dom Social Hub di Google Maps" className="group text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">
                {content}
              </a>
            ) : (
              <Link key={label} href={href} prefetch={href === "/menu"} className="group text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">
                {content}
              </Link>
            );
          })}
        </div>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-brand-dark">Menu Favorit</h2>
            <Link href="/menu" prefetch className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-brand-red">
              Lihat Semua <ChevronRight className="size-3.5" />
            </Link>
          </div>

          {featured.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white p-6 text-sm text-neutral-500">Menu sedang disiapkan.</p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {featured.map((product) => (
                <article key={product.id} className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <Link href={`/menu/${product.id}`} className="block">
                    {product.image_url ? (
                      <Image src={product.image_url} alt={product.name} width={600} height={600} unoptimized className="aspect-square w-full object-cover" />
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-brand-blush text-sm text-brand-red">No image</div>
                    )}
                  </Link>
                  <div className="p-3">
                    <h3 className="truncate text-sm font-bold text-brand-dark">{product.name}</h3>
                    <p className="mt-1 text-xs text-neutral-500">Rp{product.price.toLocaleString("id-ID")}</p>
                    <Button
                      type="button"
                      aria-label={`Tambah ${product.name}`}
                      onClick={() => add(product)}
                      className="mt-3 size-8 rounded-full bg-brand-red p-0 text-white hover:bg-brand-ink"
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-12 border-t border-brand-silver/70 pb-8 pt-8" aria-labelledby="customer-footer-title">
          <h2 id="customer-footer-title" className="text-lg font-bold tracking-[-0.02em] text-brand-dark">
            Mampir ke Dom Social Hub
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
            Coffee shop dan ruang kreatif di kawasan Pasar Lama, Kota Tangerang. Nikmati kopi, mocktail,
            frappe, dan pilihan makanan sambil berkumpul.
          </p>

          <a
            href={siteMapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-5 flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blush text-brand-red">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-brand-dark">Lokasi kami</span>
              <span className="mt-1 block text-sm leading-5 text-neutral-600">{siteConfig.address.display}</span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-red">
                Buka di Google Maps <ArrowUpRight className="size-4" aria-hidden="true" />
              </span>
            </span>
          </a>

          <div className="mt-6">
            <h3 className="text-sm font-semibold text-brand-dark">Ikuti cerita kami</h3>
            <div className="mt-3 flex flex-wrap gap-3">
              <a
                href={siteConfig.socials.instagram}
                target="_blank"
                rel="noreferrer"
                aria-label="Ikuti Dom Social Hub di Instagram"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand-silver bg-white px-4 text-sm font-semibold text-brand-dark transition hover:border-brand-red hover:text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
              >
                <HugeiconsIcon icon={InstagramIcon} size={18} aria-hidden="true" />
                Instagram
              </a>
              <a
                href={siteConfig.socials.tiktok}
                target="_blank"
                rel="noreferrer"
                aria-label="Ikuti Dom Social Hub di TikTok"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brand-silver bg-white px-4 text-sm font-semibold text-brand-dark transition hover:border-brand-red hover:text-brand-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
              >
                <HugeiconsIcon icon={TiktokIcon} size={18} aria-hidden="true" />
                TikTok
              </a>
            </div>
          </div>

          <p className="mt-8 text-xs text-neutral-500">© {new Date().getFullYear()} {siteConfig.name} · Tangerang, Banten</p>
        </footer>
      </div>
      <FloatingCartBar />
      <CustomerBottomNav />
    </main>
  );
}
