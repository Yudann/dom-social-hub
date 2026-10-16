"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock3,
  Coffee,
  RefreshCw,
  Utensils,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import CustomerBottomNav from "@/components/customer/CustomerBottomNav";
import { getCustomerOrders } from "@/services/order.service";
import { readCustomerOrderIds } from "@/lib/customer-order-history";
import { supabase } from "@/lib/supabase";
import { Order, OrderStatus } from "@/types/order";

const statusDetails: Record<
  OrderStatus,
  { label: string; Icon: LucideIcon; iconStyle: string; badgeStyle: string }
> = {
  pending: {
    label: "Menunggu diproses",
    Icon: Clock3,
    iconStyle: "bg-brand-caramel/20 text-brand-deep",
    badgeStyle: "bg-brand-caramel/20 text-brand-deep",
  },
  processing: {
    label: "Sedang disiapkan",
    Icon: ChefHat,
    iconStyle: "bg-brand-green text-white",
    badgeStyle: "bg-brand-green text-white",
  },
  ready: {
    label: "Siap disajikan",
    Icon: Utensils,
    iconStyle: "bg-brand-green text-white",
    badgeStyle: "bg-brand-green text-white",
  },
  completed: {
    label: "Selesai",
    Icon: CheckCircle2,
    iconStyle: "bg-brand-mint text-brand-green",
    badgeStyle: "bg-brand-mint text-brand-green",
  },
  cancelled: {
    label: "Dibatalkan",
    Icon: XCircle,
    iconStyle: "bg-neutral-100 text-neutral-500",
    badgeStyle: "bg-neutral-100 text-neutral-600",
  },
};

function isOngoing(order: Order) {
  return (
    order.status === "pending" ||
    order.status === "processing" ||
    order.status === "ready"
  );
}

function formatRupiah(amount: number) {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

function OrderCard({
  order,
  ongoing = false,
}: {
  order: Order;
  ongoing?: boolean;
}) {
  const { label, Icon, iconStyle, badgeStyle } = statusDetails[order.status];
  const items = order.order_items ?? order.items ?? [];
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const names = items
    .map((item) => item.product?.name)
    .filter((name): name is string => Boolean(name));
  const itemSummary =
    names.length > 0
      ? `${names.slice(0, 2).join(", ")}${names.length > 2 ? ` +${names.length - 2} menu` : ""}`
      : `${quantity} item pesanan`;
  const date = new Date(order.created_at).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

  return (
    <Link
      href={`/orders/${order.id}`}
      className={`group block rounded-2xl p-4 transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 sm:p-5 ${
        ongoing
          ? "bg-brand-mint shadow-[0_6px_18px_rgba(20,43,31,0.08)] hover:shadow-[0_10px_24px_rgba(20,43,31,0.12)]"
          : "bg-white shadow-[0_3px_12px_rgba(20,43,31,0.05)] hover:shadow-[0_8px_20px_rgba(20,43,31,0.09)]"
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-brand-deep">{order.order_number}</h3>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeStyle}`}
            >
              {label}
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-600">
            {date} · {quantity} item
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-brand-green/10 pt-3">
        <p className="min-w-0 flex-1 truncate text-sm text-neutral-700">
          {itemSummary}
        </p>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold tabular-nums text-brand-deep">
          {formatRupiah(order.total_amount)}
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}

function OrdersLoadingState() {
  return (
    <div
      className="mt-8 space-y-3"
      aria-label="Memuat riwayat pesanan"
      aria-busy="true"
    >
      {[0, 1, 2].map((item) => (
        <div key={item} className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex gap-3">
            <div className="size-11 animate-pulse rounded-xl bg-brand-mint motion-reduce:animate-none" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-32 animate-pulse rounded-full bg-brand-mint motion-reduce:animate-none" />
              <div className="h-3 w-44 max-w-full animate-pulse rounded-full bg-brand-mint/70 motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const ids = readCustomerOrderIds();
      setOrders(await getCustomerOrders(ids));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Riwayat pesanan gagal dimuat.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadOrders(), 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadOrders]);

  const ongoingOrders = useMemo(() => orders.filter(isOngoing), [orders]);
  const pastOrders = useMemo(
    () => orders.filter((order) => !isOngoing(order)),
    [orders],
  );
  const ongoingOrderKey = ongoingOrders.map((order) => order.id).join(",");

  useEffect(() => {
    if (!ongoingOrderKey) return;

    const channels = ongoingOrderKey.split(",").map((id) =>
      supabase
        .channel(`customer-order-history-${id}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "orders",
            filter: `id=eq.${id}`,
          },
          (payload) => {
            setOrders((current) =>
              current.map((order) =>
                order.id === id
                  ? { ...order, ...(payload.new as Partial<Order>) }
                  : order,
              ),
            );
          },
        )
        .subscribe(),
    );

    return () => {
      channels.forEach((channel) => void supabase.removeChannel(channel));
    };
  }, [ongoingOrderKey]);

  const hasHistory = orders.length > 0;

  return (
    <main className="min-h-screen bg-brand-cream px-4 pb-32 pt-7 sm:px-6 sm:pt-9">
      <div className="mx-auto max-w-2xl">
        <header>
          <p className="text-sm font-semibold text-brand-green">
            hardi Coffee and Eatery
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.04em] text-brand-deep sm:text-4xl">
            Pesanan Saya
          </h1>
        </header>

        {loading ? (
          <OrdersLoadingState />
        ) : error ? (
          <section
            className="mt-8 rounded-2xl bg-white p-6 text-center shadow-sm"
            role="alert"
          >
            <AlertCircle
              className="mx-auto size-9 text-brand-caramel"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-bold text-brand-deep">
              Pesanan belum bisa dimuat
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Cek koneksi internetmu, lalu coba lagi.
            </p>
            <button
              type="button"
              onClick={() => void loadOrders()}
              className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-green px-5 text-sm font-bold text-white transition hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
            >
              <RefreshCw className="size-4" aria-hidden="true" /> Coba Lagi
            </button>
          </section>
        ) : !hasHistory ? (
          <section className="mt-8 rounded-2xl bg-white px-6 py-9 text-center shadow-[0_6px_20px_rgba(20,43,31,0.06)]">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-mint text-brand-green">
              <ClipboardList className="size-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-brand-deep">
              Belum ada pesanan di perangkat ini
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-600">
              Setelah checkout, pesananmu otomatis tersimpan dan bisa dipantau
              dari halaman ini.
            </p>
            <Link
              href="/menu"
              className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-green px-5 text-sm font-bold text-white transition hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2"
            >
              Pesan Sekarang <Coffee className="size-4" aria-hidden="true" />
            </Link>
          </section>
        ) : (
          <div className="mt-8 space-y-9">
            {ongoingOrders.length > 0 && (
              <section aria-labelledby="ongoing-orders-heading">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2
                    id="ongoing-orders-heading"
                    className="text-lg font-bold tracking-[-0.02em] text-brand-deep"
                  >
                    Sedang berlangsung
                  </h2>
                  <span className="rounded-full bg-brand-green px-3 py-1 text-xs font-bold text-white">
                    {ongoingOrders.length} aktif
                  </span>
                </div>
                <div className="space-y-3">
                  {ongoingOrders.map((order) => (
                    <OrderCard key={order.id} order={order} ongoing />
                  ))}
                </div>
              </section>
            )}

            {pastOrders.length > 0 && (
              <section aria-labelledby="past-orders-heading">
                <h2
                  id="past-orders-heading"
                  className="mb-4 text-lg font-bold tracking-[-0.02em] text-brand-deep"
                >
                  Riwayat pesanan
                </h2>
                <div className="space-y-3">
                  {pastOrders.map((order) => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </div>
              </section>
            )}

            {ongoingOrders.length === 0 && (
              <div className="flex items-center gap-3 rounded-2xl bg-brand-mint px-4 py-3 text-sm text-brand-deep">
                <CheckCircle2
                  className="size-5 shrink-0 text-brand-green"
                  aria-hidden="true"
                />
                <p>Semua pesananmu sudah selesai. Terima kasih sudah mampir!</p>
              </div>
            )}
          </div>
        )}
      </div>
      <CustomerBottomNav />
    </main>
  );
}
