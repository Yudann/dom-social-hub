"use client";

import Link from "next/link";
import { ShoppingCart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/stores/cart";
import { Product } from "@/types/product";

export default function Menu({ products }: { products: Product[] }) {
  const groupedProducts = Object.entries(
    products.reduce((acc: Record<string, Product[]>, product) => {
      const category = product.category?.name ?? "Other";

      if (!acc[category]) {
        acc[category] = [];
      }

      acc[category].push(product);

      return acc;
    }, {}),
  );
  const { add, total, items } = useCart();

  return (
    <main className="min-h-screen bg-neutral-50 px-3 pb-32 pt-6 sm:px-6 lg:px-10">
      {/* Header */}

      <section className="mx-auto max-w-7xl">
        <div className="mb-6 px-1 sm:mb-8">
          <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
            Dapur Ina Aina
          </h1>

          <p className="mt-1 text-sm text-muted-foreground sm:mt-2 sm:text-base">
            Pilih menu favorit kamu hari ini 🍜
          </p>
        </div>

        {/* Product Grid by Category */}

        <div className="space-y-8 sm:space-y-10">
          {groupedProducts.map(([category, categoryProducts]) => (
            <section key={category}>
              <h2 className="mb-3 px-1 text-lg font-bold sm:mb-4 sm:text-2xl">
                {category}
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                {categoryProducts.map((product) => (
                  <div
                    key={product.id}
                    className="group overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:rounded-3xl"
                  >
                    <div className="p-2 sm:p-3">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="aspect-square w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.03] sm:rounded-2xl"
                        />
                      ) : (
                        <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-neutral-100 text-xs text-muted-foreground sm:rounded-2xl sm:text-sm">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 px-3 pb-3 sm:space-y-3 sm:px-4 sm:pb-4">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">
                        {product.name}
                      </h3>

                      <p className="text-base font-bold sm:text-lg">
                        Rp{product.price.toLocaleString("id-ID")}
                      </p>

                      <p
                        className={`text-xs font-medium ${
                          product.stock === 0
                            ? "text-red-600"
                            : product.stock <= 10
                            ? "text-yellow-600"
                            : "text-emerald-600"
                        }`}
                      >
                        {product.stock === 0
                          ? "Stok habis"
                          : `Stok tersedia: ${product.stock}`}
                      </p>

                      <Button
                        disabled={product.stock === 0}
                        onClick={() => add(product)}
                        className={`h-9 w-full rounded-xl text-xs sm:h-11 sm:rounded-2xl sm:text-sm ${
                          product.stock === 0
                            ? "cursor-not-allowed bg-neutral-300"
                            : ""
                        }`}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
                        Tambah
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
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
