"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
} from "react";
import {
  Check,
  ChefHat,
  Clock3,
  Coffee,
  Loader2,
  RefreshCw,
  Utensils,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Order, OrderItem, OrderStatus } from "@/types/order";
import { updateOrderStatus } from "@/services/order.service";
import StaffLogout from "@/components/auth/StaffLogout";
import BrandLogo from "@/components/brand/BrandLogo";

type Station = "kitchen" | "bar";
type OperationsOrder = Order & { items?: OrderItem[] };

const beverageKeywords = [
  "kopi",
  "coffee",
  "latte",
  "espresso",
  "americano",
  "cappuccino",
  "tea",
  "teh",
  "matcha",
  "cokelat",
  "juice",
  "soda",
  "drink",
];

function isBeverage(item: OrderItem) {
  if (item.station === "bar") return true;
  if (item.station === "kitchen") return false;
  if (item.product?.station === "bar") return true;
  if (item.product?.station === "kitchen") return false;
  const category = item.product?.category?.name?.toLowerCase() ?? "";
  const name = item.product?.name?.toLowerCase() ?? "";
  return (
    /minum|beverage|drink/.test(category) ||
    beverageKeywords.some((keyword) => name.includes(keyword))
  );
}

function stationItems(order: OperationsOrder, station: Station) {
  const items = order.items ?? order.order_items ?? [];
  return station === "bar"
    ? items.filter(isBeverage)
    : items.filter((item) => !isBeverage(item));
}

function nextStatus(status: OrderStatus): OrderStatus | null {
  if (status === "pending") return "processing";
  if (status === "processing") return "ready";
  if (status === "ready") return "completed";
  return null;
}

function statusLabel(status: OrderStatus) {
  if (status === "pending") return "Order baru";
  if (status === "processing") return "Sedang diproses";
  if (status === "ready") return "Siap disajikan";
  return "Selesai";
}

export default function OperationsBoard({
  station,
  initialOrders,
}: {
  station: Station;
  initialOrders: OperationsOrder[];
}) {
  const router = useRouter();
  const [orders, setOrders] = useOptimistic(
    initialOrders,
    (current: OperationsOrder[], update: { id: string; status: OrderStatus }) =>
      current.map((item) =>
        item.id === update.id ? { ...item, status: update.status } : item,
      ),
  );
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel(`${station}-orders-board`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => router.refresh(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, station]);

  const visibleOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.payment_status === "paid" &&
          order.status !== "completed" &&
          order.status !== "cancelled" &&
          stationItems(order, station).length > 0,
      ),
    [orders, station],
  );

  async function advance(order: OperationsOrder) {
    const status = nextStatus(order.status);
    if (!status) return;

    setUpdatingId(order.id);
    setError("");
    try {
      await updateOrderStatus(order.id, status);
      startTransition(() => setOrders({ id: order.id, status }));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Status gagal diperbarui.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const isKitchen = station === "kitchen";
  const Icon = isKitchen ? ChefHat : Coffee;
  const title = isKitchen ? "Kitchen Dashboard" : "Bar Dashboard";
  const subtitle = isKitchen
    ? "Siapkan makanan berdasarkan antrean order."
    : "Kelola antrean minuman dan racikan bar.";

  return (
    <main className="min-h-screen bg-brand-paper px-5 py-7 text-brand-dark sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <BrandLogo className="mb-4 w-28" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-red/70">
              Dom Social Hub Operations
            </p>
            <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-[-0.04em]">
              <Icon className="size-8 text-brand-red" />
              {title}
            </h1>
            <p className="mt-2 text-sm text-neutral-500">{subtitle}</p>
          </div>
          <StaffLogout />
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex items-center gap-2 self-start rounded-full border border-brand-red/20 bg-white px-4 py-2 text-sm font-semibold text-brand-red transition hover:bg-brand-blush focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/40 sm:self-auto"
          >
            <RefreshCw className="size-4" aria-hidden="true" /> Refresh antrean
          </button>
        </header>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-brand-blush p-4">
            {error}
          </p>
        )}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {(["pending", "processing", "ready"] as OrderStatus[]).map(
            (status) => (
              <div
                key={status}
                className="rounded-2xl bg-white p-4 shadow-[0_12px_30px_rgba(0,0,0,0.06)]"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
                  {statusLabel(status)}
                </p>
                <p className="mt-2 text-3xl font-bold text-brand-red">
                  {
                    visibleOrders.filter((order) => order.status === status)
                      .length
                  }
                </p>
              </div>
            ),
          )}
        </div>

        {visibleOrders.length === 0 ? (
          <section className="mt-8 rounded-3xl border border-dashed border-brand-red/20 bg-white p-12 text-center">
            <Utensils
              className="mx-auto size-10 text-brand-red/50"
              aria-hidden="true"
            />
            <h2 className="mt-4 text-lg font-bold">Antrean sedang kosong</h2>
            <p className="mt-2 text-sm text-neutral-500">
              Order baru akan muncul otomatis ketika Realtime Supabase aktif.
            </p>
          </section>
        ) : (
          <section className="mt-8 grid gap-5 lg:grid-cols-2">
            {visibleOrders.map((order) => {
              const items = stationItems(order, station);
              const targetStatus = nextStatus(order.status);
              return (
                <article
                  key={order.id}
                  className="rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(0,0,0,0.08)]"
                >
                  <div className="flex items-start justify-between gap-4 border-b border-black/5 pb-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-red/70">
                        {order.order_number}
                      </p>
                      <h2 className="mt-1 text-lg font-bold">
                        {order.customer_name || "Walk In Customer"}
                      </h2>
                      <p className="mt-1 text-sm text-neutral-500">
                        {order.pager_number
                          ? "Pager " + order.pager_number
                          : order.table_number
                            ? `Meja ${order.table_number}`
                            : "Take away"}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-blush px-3 py-1 text-xs font-semibold text-brand-red">
                      <Clock3 className="size-3.5" />
                      {statusLabel(order.status)}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-2xl bg-brand-paper px-4 py-3"
                      >
                        <span className="font-medium">
                          {item.product_name || item.product?.name || "Produk"}
                          {item.variant_name ? " · " + item.variant_name : ""}
                        </span>
                        <span className="font-bold text-brand-red">
                          x{item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {targetStatus && (
                    <button
                      type="button"
                      onClick={() => void advance(order)}
                      disabled={updatingId === order.id}
                      className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-red text-sm font-bold text-white transition hover:bg-brand-ink disabled:cursor-wait disabled:opacity-60"
                    >
                      {updatingId === order.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : targetStatus === "completed" ? (
                        <Check className="size-4" />
                      ) : (
                        <ChefHat className="size-4" />
                      )}
                      {targetStatus === "processing"
                        ? "Mulai diproses"
                        : targetStatus === "ready"
                          ? "Tandai siap"
                          : "Selesaikan order"}
                    </button>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
