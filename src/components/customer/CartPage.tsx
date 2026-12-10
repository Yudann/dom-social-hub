"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Utensils,
} from "lucide-react";
import { cartLineKey } from "@/lib/cart-items";
import { useCart } from "@/stores/cart";

function formatRupiah(amount: number) {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

export default function CartPage() {
  const { items, change, remove, total, totalItems } = useCart();

  if (!items.length) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-brand-paper px-5 py-12">
        <div className="w-full max-w-md text-center">
          <div className="relative mx-auto flex size-28 items-center justify-center rounded-[2rem] bg-brand-red text-white shadow-[0_12px_24px_rgba(0,0,0,0.16)]">
            <ShoppingBag
              className="size-11"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <span className="absolute -bottom-2 -right-2 flex size-9 items-center justify-center rounded-full border-4 border-brand-paper bg-brand-silver text-brand-ink">
              <Utensils className="size-4" aria-hidden="true" />
            </span>
          </div>
          <h1 className="mt-7 text-2xl font-bold tracking-[-0.03em] text-brand-ink">
            Keranjang masih kosong
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-neutral-600">
            Temukan kopi dan menu favoritmu, lalu kumpulkan semuanya di sini.
          </p>
          <Link
            href="/menu"
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-red px-6 text-sm font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.16)] transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
          >
            Jelajahi Menu <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-brand-paper px-4 pb-36 pt-6 sm:px-6 sm:pt-9">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/menu"
          className="inline-flex min-h-10 items-center gap-2 rounded-full pr-3 text-sm font-semibold text-brand-red transition hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-white shadow-sm">
            <ArrowLeft className="size-4" aria-hidden="true" />
          </span>
          Lanjut pilih menu
        </Link>

        <header className="mb-7 mt-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-[-0.04em] text-brand-ink sm:text-4xl">
              Keranjang
            </h1>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              Pastikan pilihanmu sudah pas sebelum checkout.
            </p>
          </div>
          <span className="mb-1 shrink-0 rounded-full bg-brand-blush px-3 py-1.5 text-xs font-bold text-brand-red">
            {totalItems} item
          </span>
        </header>

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
          <section
            aria-label="Item dalam keranjang"
            className="space-y-3 sm:space-y-4"
          >
            {items.map((item) => (
              <article
                key={cartLineKey(item)}
                className="flex gap-3 rounded-2xl bg-white p-3 shadow-[0_3px_12px_rgba(0,0,0,0.05)] sm:gap-4 sm:p-4"
              >
                {item.image_url ? (
                  <Image
                    src={item.image_url}
                    alt={item.name}
                    width={160}
                    height={160}
                    unoptimized
                    className="size-[5.25rem] shrink-0 rounded-xl object-cover sm:size-24"
                  />
                ) : (
                  <div className="flex size-[5.25rem] shrink-0 items-center justify-center rounded-xl bg-brand-blush text-brand-red sm:size-24">
                    <Utensils className="size-7" aria-hidden="true" />
                  </div>
                )}

                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-brand-dark sm:text-base">
                        {item.name}
                        {item.variant_name ? " · " + item.variant_name : ""}
                      </h2>
                      <p className="mt-1 text-xs text-neutral-500">
                        {formatRupiah(item.price)} / item
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(cartLineKey(item))}
                      aria-label={`Hapus ${item.name}${item.variant_name ? " · " + item.variant_name : ""} dari keranjang`}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="inline-flex h-9 items-center gap-1 rounded-full bg-brand-paper p-1">
                      <button
                        type="button"
                        onClick={() => change(cartLineKey(item), -1)}
                        aria-label={`Kurangi jumlah ${item.name}${item.variant_name ? " · " + item.variant_name : ""}`}
                        className="flex size-7 items-center justify-center rounded-full text-brand-red transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </button>
                      <span
                        className="min-w-6 text-center text-sm font-bold tabular-nums text-brand-dark"
                        aria-live="polite"
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => change(cartLineKey(item), 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label={`Tambah jumlah ${item.name}${item.variant_name ? " · " + item.variant_name : ""}`}
                        className="flex size-7 items-center justify-center rounded-full bg-brand-red text-white transition hover:bg-brand-ink disabled:cursor-not-allowed disabled:bg-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-right text-sm font-bold tabular-nums text-brand-ink sm:text-base">
                      {formatRupiah(item.price * item.quantity)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <aside className="hidden rounded-2xl bg-white p-5 shadow-[0_3px_12px_rgba(0,0,0,0.05)] lg:sticky lg:top-6 lg:block">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-brand-ink">
              Ringkasan Pesanan
            </h2>
            <div className="mt-5 flex items-center justify-between border-b border-black/5 pb-4 text-sm text-neutral-600">
              <span>{totalItems} item</span>
              <span className="font-semibold tabular-nums text-brand-dark">
                {formatRupiah(total)}
              </span>
            </div>
            <div className="flex items-end justify-between gap-3 py-4">
              <span className="text-sm font-semibold text-brand-dark">
                Total
              </span>
              <span className="text-xl font-bold tabular-nums tracking-[-0.03em] text-brand-ink">
                {formatRupiah(total)}
              </span>
            </div>
            <Link
              href="/checkout"
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-red px-5 text-sm font-bold text-white transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
            >
              Lanjut Checkout{" "}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="mt-3 text-center text-xs leading-5 text-neutral-500">
              Rincian pembayaran dikonfirmasi di langkah berikutnya.
            </p>
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-brand-paper/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto max-w-xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-neutral-600">
              Total · {totalItems} item
            </span>
            <span className="text-lg font-bold tabular-nums text-brand-ink">
              {formatRupiah(total)}
            </span>
          </div>
          <Link
            href="/checkout"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-red px-5 text-sm font-bold text-white shadow-[0_6px_14px_rgba(0,0,0,0.16)] transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
          >
            Checkout <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
}
