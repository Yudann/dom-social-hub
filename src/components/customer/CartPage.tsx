"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Utensils,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/stores/cart";

type CartItem = {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string | null;
  stock: number;
};

export default function CartPage() {
  const { items, change, remove, total } = useCart();

  if (!items.length) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
            <ShoppingBag className="h-10 w-10 text-muted-foreground" />
          </div>

          <h1 className="mt-5 text-2xl font-bold">Keranjang kosong</h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Yuk pilih menu favorit kamu terlebih dahulu.
          </p>

          <Button className="mt-6 h-12 w-full rounded-2xl">
            <Link href="/">
              Lihat Menu
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main
      className="
      min-h-screen
      bg-neutral-50
      px-4
      pb-40
      pt-6
      sm:px-6
    "
    >
      <div className="mx-auto max-w-3xl">
        {/* Header */}

        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">Keranjang</h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Periksa kembali pesanan kamu sebelum checkout.
          </p>
        </div>

        {/* Items */}

        <div className="space-y-4">
          {items.map((item: CartItem) => (
            <div
              key={item.product_id}
              className="
                flex
                gap-4
                rounded-3xl
                bg-white
                p-4
                shadow-sm
                transition
                hover:shadow-md
              "
            >
              {/* Image */}

              {item.image_url ? (
                <Image
                  src={item.image_url}
                  alt={item.name}
                  width={160}
                  height={160}
                  unoptimized
                  className="
                      h-20
                      w-20
                      rounded-2xl
                      object-cover
                    "
                />
              ) : (
                <div
                  className="
                    flex
                    h-20
                    w-20
                    items-center
                    justify-center
                    rounded-2xl
                    bg-neutral-100
                    "
                >
                  <Utensils className="h-6 w-6 text-muted-foreground" />
                </div>
              )}

              {/* Content */}

              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <h2 className="font-semibold">{item.name}</h2>

                  <p className={`mt-1 text-xs font-medium ${
                    item.stock <= 10 ? "text-yellow-600" : "text-emerald-600"
                  }`}>
                    Stok tersedia: {item.stock}
                  </p>

                  <p className="mt-1 font-bold">
                    Rp
                    {(item.price * item.quantity).toLocaleString("id-ID")}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  {/* Quantity */}

                  <div
                    className="
                    flex
                    items-center
                    gap-3
                    rounded-xl
                    bg-neutral-100
                    px-2
                    py-1
                    "
                  >
                    <button
                      onClick={() => change(item.product_id, -1)}
                      className="
                      flex
                      h-8
                      w-8
                      items-center
                      justify-center
                      rounded-lg
                      transition
                      hover:bg-white
                      "
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <span className="min-w-5 text-center font-medium">
                      {item.quantity}
                    </span>

                    <button
                      onClick={() => change(item.product_id, 1)}
                      className="
                      flex
                      h-8
                      w-8
                      items-center
                      justify-center
                      rounded-lg
                      transition
                      hover:bg-white
                      "
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Delete */}

                  <button
                    onClick={() => remove(item.product_id)}
                    className="
                    flex
                    items-center
                    gap-1
                    text-sm
                    text-red-500
                    transition
                    hover:text-red-600
                    "
                  >
                    <Trash2 className="h-4 w-4" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Checkout */}

      <div
        className="
        fixed
        bottom-0
        left-0
        right-0
        z-50
        border-t
        bg-white/90
        p-4
        backdrop-blur
        "
      >
        <div className="mx-auto max-w-3xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Total Pembayaran
            </span>

            <span className="text-xl font-bold">
              Rp{total.toLocaleString("id-ID")}
            </span>
          </div>

          <div className="flex w-full gap-3">
            <Link href="/" className="flex-1">
              <Button variant="outline" className="h-12 w-full rounded-2xl">
                Belanja Lagi
              </Button>
            </Link>

            <Link href="/checkout" className="flex-1">
              <Button className="h-12 w-full rounded-2xl">
                Checkout
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
