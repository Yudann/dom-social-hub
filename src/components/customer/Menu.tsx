"use client";

import Link from "next/link";
import { ShoppingCart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/stores/cart";
import { Product } from "@/types/product";

export default function Menu({ products }: { products: Product[] }) {
  const { add, total, items } = useCart();

  return (
    <main className="min-h-screen bg-neutral-50 px-4 pb-32 pt-6 sm:px-6 lg:px-10">
      {/* Header */}

      <section className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Dapur Ina Aina
          </h1>

          <p className="mt-2 text-muted-foreground">
            Pilih menu favorit kamu hari ini 🍜
          </p>
        </div>

        {/* Product Grid */}

        <div
          className="
          grid 
          gap-5
          sm:grid-cols-2
          lg:grid-cols-3
          xl:grid-cols-4
          "
        >
          {products.map((product) => (
            <div
              key={product.id}
              className="
              group
              overflow-hidden
              rounded-3xl
              bg-white
              shadow-sm
              transition-all
              duration-300
              hover:-translate-y-1
              hover:shadow-xl
              "
            >
              {/* Image */}

              <div className="p-3">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="
                    h-48
                    w-full
                    rounded-2xl
                    object-cover
                    transition-transform
                    duration-300
                    group-hover:scale-[1.03]
                    "
                  />
                ) : (
                  <div
                    className="
                    flex
                    h-48
                    items-center
                    justify-center
                    rounded-2xl
                    bg-neutral-100
                    text-sm
                    text-muted-foreground
                    "
                  >
                    No Image
                  </div>
                )}
              </div>

              {/* Content */}

              <div className="space-y-3 px-4 pb-4">
                <div>
                  <h2 className="font-semibold">{product.name}</h2>

                  <p className="mt-1 text-lg font-bold">
                    Rp{product.price.toLocaleString("id-ID")}
                  </p>
                </div>

                <Button
                  onClick={() => add(product)}
                  className="
                  h-11
                  w-full
                  rounded-2xl
                  "
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Cart Floating Bar */}

      {items.length > 0 && (
        <div
          className="
            fixed
            bottom-4
            left-4
            right-4
            z-50
            mx-auto
            max-w-xl
            "
        >
          <Link href="/cart">
            <div
              className="
                flex
                items-center
                justify-between
                rounded-3xl
                bg-black
                px-5
                py-4
                text-white
                shadow-2xl
                transition
                hover:scale-[1.02]
                "
            >
              <div className="flex items-center gap-3">
                <div
                  className="
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-full
                    bg-white/10
                    "
                >
                  <ShoppingCart className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-sm opacity-80">Keranjang</p>

                  <p className="font-semibold">{items.length} item</p>
                </div>
              </div>

              <p className="font-bold">Rp{total.toLocaleString("id-ID")}</p>
            </div>
          </Link>
        </div>
      )}
    </main>
  );
}
