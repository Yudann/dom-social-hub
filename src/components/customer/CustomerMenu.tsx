"use client";

import { useMemo, useState } from "react";
import { Product } from "@/types/product";
import { PaymentMethod } from "@/types/order";
import { CartItem } from "@/stores/cart";
import { createOrder } from "@/services/order.service";
import { useRouter } from "next/navigation";
import Notification from "@/components/ui/Notification";
import Image from "next/image";

export default function CustomerMenu({ products }: { products: Product[] }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [table, setTable] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [error, setError] = useState("");
  const router = useRouter();

  const total = useMemo(
    () => cart.reduce((a, b) => a + b.price * b.quantity, 0),
    [cart],
  );

  function add(product: Product) {
    setCart((old) => {
      const found = old.find((x) => x.product_id === product.id);
      if (found) {
        return old.map((x) =>
          x.product_id === product.id ? { ...x, quantity: x.quantity + 1 } : x,
        );
      }

      return [
        ...old,
        {
          product_id: product.id,
          name: product.name,
          price: product.price,
          stock: product.stock,
          quantity: 1,
        },
      ];
    });
  }

  function changeQty(id: string, value: number) {
    setCart((old) =>
      old.map((item) =>
        item.product_id === id
          ? { ...item, quantity: Math.max(1, item.quantity + value) }
          : item,
      ),
    );
  }

  async function checkout() {
    if (!cart.length) return;

    try {
      setError("");
      const order = await createOrder({
        customer_name: name || "Guest",
        table_number: table || null,
        payment_method: payment,
        source: "customer",
        items: cart,
      });
      router.push(`/payment/${order.id}`);
      setCart([]);
      setName("");
      setTable("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pesanan gagal dibuat");
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50 pb-28 p-4">
      <h1 className="text-2xl font-bold">Dom Social Hub</h1>
      <p className="text-sm text-muted-foreground mb-5">
        Pilih menu favorit kamu
      </p>
      {error && <Notification type="error" message={error} />}

      <div className="grid grid-cols-2 gap-4">
        {products.map((product) => (
          <div key={product.id} className="rounded-3xl bg-white p-3 shadow-sm">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.name}
                width={640}
                height={320}
                unoptimized
                className="h-32 w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="h-32 rounded-2xl bg-muted" />
            )}
            <h2 className="mt-3 font-semibold text-sm">{product.name}</h2>
            <p className="text-sm">Rp{product.price.toLocaleString("id-ID")}</p>
            <button
              onClick={() => add(product)}
              className="mt-3 w-full rounded-xl bg-black py-2 text-white text-sm"
            >
              Tambah
            </button>
          </div>
        ))}
      </div>

      <div className="fixed bottom-3 left-3 right-3 rounded-3xl bg-white p-4 shadow-xl">
        <div className="flex justify-between font-bold">
          <span>{cart.length} Item</span>
          <span>Rp{total.toLocaleString("id-ID")}</span>
        </div>

        {cart.length > 0 && (
          <div className="mt-2 space-y-1 text-sm">
            {cart.map((item) => (
              <div key={item.product_id} className="flex justify-between">
                <span>
                  {item.name} x{item.quantity}
                </span>
                <div>
                  <button onClick={() => changeQty(item.product_id, -1)}>
                    −
                  </button>
                  <button
                    onClick={() => changeQty(item.product_id, 1)}
                    className="ml-2"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <input
          className="mt-3 w-full rounded-xl border p-2"
          placeholder="Nama"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="mt-2 w-full rounded-xl border p-2"
          placeholder="Nomor meja"
          value={table}
          onChange={(e) => setTable(e.target.value)}
        />

        <select
          className="mt-2 w-full rounded-xl border p-2"
          value={payment}
          onChange={(e) => setPayment(e.target.value as PaymentMethod)}
        >
          <option value="cash">Bayar di kasir</option>
          <option value="midtrans">Bayar sekarang</option>
        </select>

        <button
          onClick={checkout}
          disabled={!cart.length}
          className="mt-3 w-full rounded-xl bg-black py-3 text-white disabled:opacity-50"
        >
          Pesan Sekarang
        </button>
      </div>
    </main>
  );
}
