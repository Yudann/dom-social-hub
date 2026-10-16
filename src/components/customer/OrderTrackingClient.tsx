"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChefHat, Clock3, Coffee, RefreshCw, Utensils } from "lucide-react";
import ReceiptCard from "@/components/order/ReceiptCard";
import { supabase } from "@/lib/supabase";
import { Order, OrderStatus } from "@/types/order";

const statusSteps: { status: OrderStatus; label: string; Icon: typeof CheckCircle2 }[] = [
  { status: "pending", label: "Pesanan diterima", Icon: CheckCircle2 },
  { status: "processing", label: "Sedang diproses", Icon: ChefHat },
  { status: "ready", label: "Siap disajikan", Icon: Utensils },
  { status: "completed", label: "Selesai", Icon: CheckCircle2 },
];

const statusRank: Record<OrderStatus, number> = {
  pending: 0,
  processing: 1,
  ready: 2,
  completed: 3,
  cancelled: -1,
};

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function OrderTrackingClient({ initialOrder }: { initialOrder: Order }) {
  const [order, setOrder] = useState(initialOrder);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const channel = supabase
      .channel(`customer-order-${initialOrder.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${initialOrder.id}`,
        },
        (payload) => {
          setOrder((current) => ({ ...current, ...(payload.new as Partial<Order>) }));
        },
      )
      .subscribe((status) => setIsConnected(status === "SUBSCRIBED"));

    return () => {
      setIsConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [initialOrder.id]);

  const currentRank = statusRank[order.status];
  const statusCopy = useMemo(() => {
    if (order.status === "completed") return "Pesanan sudah selesai. Terima kasih sudah mampir!";
    if (order.status === "ready") return "Pesananmu siap disajikan. Silakan ambil di counter.";
    if (order.status === "processing") return "Barista dan kitchen sedang menyiapkan pesananmu.";
    if (order.status === "cancelled") return "Pesanan ini dibatalkan. Hubungi kasir bila perlu bantuan.";
    return "Pesanan sudah diterima dan akan segera diproses.";
  }, [order.status]);

  return (
    <main className="min-h-screen bg-brand-cream px-4 py-6 text-brand-dark">
      <div className="mx-auto max-w-md space-y-5">
        <section className="rounded-3xl bg-white p-6 text-center shadow-[0_18px_50px_rgba(20,43,31,0.08)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-mint text-brand-green">
            <Coffee className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-green/70">hardi Coffee and Eatery</p>
          <h1 className="mt-2 text-xl font-bold">Status Pesanan</h1>
          <p className="mt-1 text-sm text-neutral-500">{order.order_number}</p>
          <p className="mt-4 text-sm leading-6 text-neutral-600">{statusCopy}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-mint px-3 py-1.5 text-xs font-semibold text-brand-green" aria-live="polite">
            <span className={`size-2 rounded-full ${isConnected ? "bg-brand-green" : "bg-brand-caramel"}`} />
            {isConnected ? "Pembaruan otomatis aktif" : "Menunggu pembaruan"}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_18px_50px_rgba(20,43,31,0.08)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold">Perjalanan Pesanan</h2>
            <RefreshCw className={`size-4 text-brand-green ${isConnected ? "animate-spin [animation-duration:3s]" : ""}`} aria-hidden="true" />
          </div>
          <div className="space-y-5">
            {statusSteps.map(({ status, label, Icon }) => {
              const active = statusRank[status] <= currentRank;
              const current = status === order.status;
              return (
                <div key={status} className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-brand-green text-white" : "bg-brand-mint text-brand-green/35"} ${current ? "ring-4 ring-brand-mint" : ""}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className={`text-sm ${active ? "font-semibold text-brand-dark" : "text-neutral-400"}`}>{label}</p>
                    <p className="text-xs text-neutral-400">{current ? "Status saat ini" : active ? "Selesai" : "Menunggu"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_18px_50px_rgba(20,43,31,0.08)]">
          <div className="flex items-center gap-2">
            <Clock3 className="size-5 text-brand-green" aria-hidden="true" />
            <h2 className="font-bold">Ringkasan</h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-neutral-500">Customer</span><span className="font-semibold">{order.customer_name || "Walk In Customer"}</span></div>
            <div className="flex justify-between"><span className="text-neutral-500">Meja</span><span className="font-semibold">{order.table_number || "Take away"}</span></div>
            <div className="flex justify-between border-t border-black/5 pt-3"><span className="text-neutral-500">Total</span><span className="font-bold text-brand-green">{formatCurrency(order.total_amount)}</span></div>
          </div>
        </section>

        <ReceiptCard order={order} showHome compactMobile />
      </div>
    </main>
  );
}
