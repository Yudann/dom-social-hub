"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/stores/cart";

export default function FloatingCartBar() {
  const { totalItems, total } = useCart();

  if (totalItems === 0) return null;

  return (
    <Link
      href="/cart"
      aria-label={`Buka keranjang, ${totalItems} item, total Rp${total.toLocaleString("id-ID")}`}
      className="fixed bottom-[5.75rem] left-4 right-4 z-30 mx-auto flex min-h-14 max-w-md items-center justify-between gap-3 rounded-2xl bg-brand-deep px-4 py-3 text-white shadow-[0_8px_24px_rgba(20,43,31,0.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-brand-green focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
          <ShoppingBag className="size-5" aria-hidden="true" />
          <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-brand-caramel px-1 text-[10px] font-bold leading-5 text-brand-deep">
            {totalItems}
          </span>
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-5">Lihat Keranjang</span>
          <span className="block text-xs text-white/75">{totalItems} item dipilih</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-sm font-bold tabular-nums">
        Rp{total.toLocaleString("id-ID")}
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
