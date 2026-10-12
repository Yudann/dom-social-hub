"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Product } from "@/types/product";
import { useCart } from "@/stores/cart";
import CustomerBottomNav from "./CustomerBottomNav";

export default function CustomerMenuPage({ products, tableNumber }: { products: Product[]; tableNumber?: string | null }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const { add, totalItems, total, setTableNumber } = useCart();
  const categories = ["Semua", ...Array.from(new Set(products.map((product) => product.category?.name).filter(Boolean) as string[]))];

  const filtered = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "Semua" || product.category?.name === category;
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  }), [category, products, query]);

  useEffect(() => {
    if (tableNumber) setTableNumber(tableNumber);
  }, [setTableNumber, tableNumber]);

  return (
    <main className="min-h-screen bg-brand-cream px-4 pb-32 pt-7 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-neutral-500">hardi Coffee and Eatery</p>
            <h1 className="mt-1 text-3xl font-bold tracking-[-0.04em] text-brand-dark">Menu</h1>
          </div>
          <Link href="/" className="rounded-full p-2 text-brand-green hover:bg-white" aria-label="Kembali ke home">
            <ArrowRight className="size-5 rotate-180" />
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-full bg-white px-4 py-3 shadow-sm ring-1 ring-black/5">
          <Search className="size-5 text-neutral-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari menu favoritmu..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-neutral-400" />
          <SlidersHorizontal className="size-5 text-neutral-500" aria-hidden="true" />
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Filter kategori">
          {categories.map((item) => (
            <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${category === item ? "bg-brand-green text-white" : "bg-white text-neutral-500 hover:text-brand-green"}`}>
              {item}
            </button>
          ))}
        </div>

        <div className="mt-8 space-y-8">
          {filtered.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 text-center text-sm text-neutral-500">Menu tidak ditemukan.</div>
          ) : (
            Object.entries(filtered.reduce<Record<string, Product[]>>((groups, product) => {
              const key = product.category?.name ?? "Lainnya";
              (groups[key] ??= []).push(product);
              return groups;
            }, {})).map(([group, groupProducts]) => (
              <section key={group}>
                <h2 className="text-lg font-bold text-brand-dark">{group}</h2>
                <div className="mt-4 space-y-3">
                  {groupProducts.map((product) => (
                    <article key={product.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
                      <Link href={`/menu/${product.id}`} className="shrink-0">
                        {product.image_url ? <Image src={product.image_url} alt={product.name} width={160} height={160} unoptimized className="size-20 rounded-xl object-cover" /> : <div className="flex size-20 items-center justify-center rounded-xl bg-brand-mint text-xs text-brand-green">No image</div>}
                      </Link>
                      <Link href={`/menu/${product.id}`} className="min-w-0 flex-1">
                        <h3 className="font-bold text-brand-dark">{product.name}</h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-neutral-500">{product.description || "Racikan hardi yang dibuat untuk menemani harimu."}</p>
                        <p className="mt-1 text-sm font-bold text-brand-green">Rp{product.price.toLocaleString("id-ID")}</p>
                      </Link>
                      <button type="button" disabled={product.stock === 0} onClick={() => add(product)} aria-label={`Tambah ${product.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-green text-white transition hover:bg-brand-deep disabled:bg-neutral-200 disabled:text-neutral-400">
                        <Plus className="size-4" />
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>

      {totalItems > 0 && <Link href="/cart" className="fixed bottom-24 left-4 right-4 z-30 mx-auto flex max-w-md items-center justify-between rounded-full bg-brand-green px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-green/20"><span>{totalItems} item di keranjang</span><span>Rp{total.toLocaleString("id-ID")} <ArrowRight className="ml-1 inline size-4" /></span></Link>}
      <CustomerBottomNav />
    </main>
  );
}
