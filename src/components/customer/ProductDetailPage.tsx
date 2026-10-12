"use client";

import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Product } from "@/types/product";
import { useCart } from "@/stores/cart";
import Image from "next/image";

export default function ProductDetailPage({ product }: { product: Product }) {
  const router = useRouter();
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);

  function addToCart() {
    for (let index = 0; index < quantity; index += 1) add(product);
    router.push("/cart");
  }

  return (
    <main className="min-h-screen bg-brand-cream pb-8">
      <div className="relative mx-auto max-w-2xl overflow-hidden bg-white sm:my-8 sm:rounded-[2rem] sm:shadow-xl">
        <div className="relative aspect-[4/3] bg-brand-mint">
          {product.image_url ? <Image src={product.image_url} alt={product.name} fill unoptimized sizes="(min-width: 640px) 672px, 100vw" className="object-cover" /> : <div className="flex h-full items-center justify-center text-brand-green">No image</div>}
          <button type="button" onClick={() => router.back()} aria-label="Kembali" className="absolute left-5 top-5 flex size-10 items-center justify-center rounded-full bg-white/90 text-brand-dark shadow-sm backdrop-blur hover:bg-white"><ArrowLeft className="size-5" /></button>
        </div>

        <div className="relative -mt-8 rounded-t-[2rem] bg-white px-6 pb-7 pt-7 sm:px-10">
          <p className="text-sm font-semibold text-brand-green">{product.category?.name ?? "Menu Hardy"}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.04em] text-brand-dark">{product.name}</h1>
          <p className="mt-2 text-xl font-bold text-brand-green">Rp{product.price.toLocaleString("id-ID")}</p>
          <p className="mt-6 text-sm leading-7 text-neutral-600">{product.description || "Racikan pilihan Hardy Coffee and Eatery, dibuat segar untuk menemani setiap cerita."}</p>

          <div className="mt-7 flex items-center justify-between border-t border-black/5 pt-5">
            <span className="font-bold text-brand-dark">Jumlah</span>
            <div className="flex items-center gap-4 rounded-full bg-brand-cream p-1">
              <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Kurangi jumlah" className="flex size-9 items-center justify-center rounded-full bg-white text-brand-green shadow-sm"><Minus className="size-4" /></button>
              <span className="min-w-5 text-center font-bold">{quantity}</span>
              <button type="button" onClick={() => setQuantity((value) => Math.min(product.stock || 1, value + 1))} aria-label="Tambah jumlah" className="flex size-9 items-center justify-center rounded-full bg-brand-green text-white shadow-sm" disabled={quantity >= product.stock}><Plus className="size-4" /></button>
            </div>
          </div>

          <button type="button" onClick={addToCart} disabled={product.stock === 0} className="mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-brand-green text-base font-bold text-white shadow-lg shadow-brand-green/20 transition hover:bg-brand-deep disabled:bg-neutral-300"><ShoppingBag className="size-5" /> {product.stock === 0 ? "Stok Habis" : "Tambah ke Keranjang"}</button>
        </div>
      </div>
    </main>
  );
}
