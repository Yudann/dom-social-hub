"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cartLineKey } from "@/lib/cart-items";
import { createOrder } from "@/services/order.service";
import { useCashierCart } from "@/stores/cashier-cart";
import { Search, Plus, Minus, Trash2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Product } from "@/types/product";
import Image from "next/image";
import Notification from "@/components/ui/Notification";

type BillingItem = {
  product_id: string;
  variant_id?: string | null;
  variant_name?: string | null;
  name: string;
  price: number;
  quantity: number;
  stock: number;
};

export default function BillingPage({
  products,
}: {
  products: { category: string; products: Product[] }[];
}) {
  const { items, add, change, remove, total, clear, hold, resume, heldOrders } =
    useCashierCart();
  const requestKey = useRef<string | null>(null);
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [pager, setPager] = useState("");
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (
        event.key === "Escape" &&
        document.activeElement === searchRef.current
      ) {
        setSearch("");
        searchRef.current?.blur();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const filtered = useMemo(
    () =>
      products
        .map((group) => ({
          ...group,
          products: group.products.filter((p) =>
            p.name.toLowerCase().includes(search.toLowerCase()),
          ),
        }))
        .filter((group) => group.products.length > 0),
    [products, search],
  );

  async function submit() {
    if (!items.length) return;

    setLoading(true);
    setError("");
    try {
      requestKey.current ??= crypto.randomUUID();
      const order = await createOrder({
        request_key: requestKey.current,
        customer_name: name || "Walk In Customer",
        table_number: tableNumber.trim() || null,
        pager_number: Number(pager),
        source: "cashier",
        payment_method: "pending",
        items: items.map((i: BillingItem) => ({
          product_id: i.product_id,
          variant_id: i.variant_id,
          quantity: i.quantity,
          price: i.price,
        })),
      });

      clear();
      router.push(`/cashier/payment?order=${order.id}`);
    } catch (cause) {
      if (cause instanceof Error && cause.name === "OrderRejected")
        requestKey.current = null;
      setError(
        cause instanceof Error
          ? cause.message
          : "Order gagal dibuat. Coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <div className="sticky top-0 z-20 -mx-5 bg-white px-5 pb-5">
            <h1 className="pt-1 text-2xl font-bold">Buat Pesanan</h1>
            <div className="mt-5 flex items-center gap-2 rounded-xl border bg-white px-4">
              <Search className="size-4" />
              <input
                ref={searchRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk..."
                aria-label="Cari produk"
                className="h-12 w-full outline-none"
              />
              <kbd className="hidden rounded-md border bg-neutral-50 px-2 py-1 text-xs text-muted-foreground sm:inline-flex">
                Ctrl K
              </kbd>
            </div>
          </div>

          <div className="mt-5 space-y-8">
            {filtered.map((group) => (
              <section key={group.category}>
                <h2 className="mb-3 text-lg font-bold">{group.category}</h2>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {group.products.map((p) => (
                    <div key={p.id}>
                      <button
                        key={p.id}
                        onClick={() =>
                          add(
                            p,
                            p.variants?.find(
                              (v) => v.id === variants[p.id] && v.active,
                            ),
                          )
                        }
                        disabled={p.stock === 0}
                        className={`rounded-2xl border p-3 text-left transition hover:shadow-md ${p.stock === 0 ? "opacity-50 cursor-not-allowed bg-neutral-100" : ""}`}
                      >
                        {p.image_url ? (
                          <Image
                            src={p.image_url}
                            alt={p.name}
                            width={640}
                            height={320}
                            unoptimized
                            className="h-32 w-full rounded-xl object-cover"
                          />
                        ) : (
                          <div className="h-32 rounded-xl bg-neutral-100" />
                        )}

                        <p className="mt-3 font-semibold">{p.name}</p>
                        <p>Rp{p.price.toLocaleString("id-ID")}</p>

                        <p
                          className={`mt-1 text-sm font-medium ${p.stock === 0 ? "text-red-600" : p.stock <= 10 ? "text-yellow-600" : "text-neutral-600"}`}
                        >
                          {p.stock === 0 ? "Stok habis" : `Stok: ${p.stock}`}
                        </p>

                        <Plus className="mt-2 size-4" />
                      </button>
                      {Boolean(p.variants?.some((v) => v.active)) && (
                        <select
                          aria-label={"Varian " + p.name}
                          value={variants[p.id] || ""}
                          onChange={(e) =>
                            setVariants((old) => ({
                              ...old,
                              [p.id]: e.target.value,
                            }))
                          }
                          className="mt-2 h-11 w-full rounded-lg border px-2"
                        >
                          <option value="">Standar</option>
                          {p.variants
                            ?.filter((v) => v.active)
                            .map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name} (+{v.price_adjustment})
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:self-start lg:overflow-y-auto">
          <div className="flex gap-2 items-center">
            <ShoppingCart />
            <h2 className="text-xl font-bold">Keranjang</h2>
          </div>
          <label className="block text-sm font-medium">
            Nomor pager
            <input
              value={pager}
              onChange={(e) => setPager(e.target.value)}
              type="number"
              min={1}
              max={999}
              required
              className="mt-2 h-12 w-full rounded-xl border px-4"
            />
          </label>
          {error && (
            <div className="mt-4">
              <Notification type="error" message={error} />
            </div>
          )}
          <div className="mt-5 space-y-3">
            {items.map((i: BillingItem) => (
              <div
                key={cartLineKey(i)}
                className="flex justify-between rounded-2xl bg-neutral-50 p-3"
              >
                <div>
                  <p className="font-medium">
                    {i.name}
                    {i.variant_name ? " · " + i.variant_name : ""}
                  </p>
                  <p
                    className={`text-xs ${i.stock <= 10 ? "text-yellow-600" : "text-neutral-600"}`}
                  >
                    Stok tersedia: {i.stock}
                  </p>
                  <p>Rp{(i.price * i.quantity).toLocaleString("id-ID")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => change(cartLineKey(i), -1)}>
                    <Minus className="size-4" />
                  </button>
                  {i.quantity}
                  <button
                    disabled={i.quantity >= i.stock}
                    onClick={() => change(cartLineKey(i), 1)}
                  >
                    <Plus className="size-4" />
                  </button>
                  <button onClick={() => remove(cartLineKey(i))}>
                    <Trash2 className="size-4 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <input
            className="mt-5 h-12 w-full rounded-xl border px-4"
            placeholder="Nama customer"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="mt-3 h-12 w-full rounded-xl border px-4"
            inputMode="numeric"
            placeholder="Nomor meja (opsional)"
            value={tableNumber}
            onChange={(e) =>
              setTableNumber(e.target.value.replace(/[^0-9]/g, ""))
            }
          />
          <div className="mt-5 flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>Rp{total.toLocaleString("id-ID")}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              disabled={!items.length || loading}
              onClick={() => hold(name || "Walk In Customer")}
              className="h-11 rounded-2xl"
            >
              Simpan Sementara
            </Button>
            <Button
              disabled={!items.length || loading}
              onClick={submit}
              className="h-11 rounded-2xl"
            >
              Lanjut Pembayaran
            </Button>
          </div>
          {heldOrders.length > 0 && (
            <div className="mt-5 border-t pt-4">
              <p className="text-sm font-semibold">
                Order tersimpan ({heldOrders.length})
              </p>
              <div className="mt-2 space-y-2">
                {heldOrders.map((draft) => (
                  <button
                    key={draft.id}
                    onClick={() => resume(draft.id)}
                    className="flex w-full items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 text-left text-sm hover:bg-neutral-100"
                  >
                    <span>
                      {draft.label} · {draft.items.length} item
                    </span>
                    <span className="font-semibold">Lanjutkan</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
