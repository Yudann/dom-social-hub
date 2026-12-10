"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChefHat, Clock3, Coffee, Utensils } from "lucide-react";
import ReceiptCard from "@/components/order/ReceiptCard";
import OrderStatusArtwork from "@/components/customer/OrderStatusArtwork";
import { subscribeCustomerOrders } from "@/lib/customer-order-events";
import { getCustomerOrders } from "@/services/order.service";
import { Order, OrderStatus } from "@/types/order";
import Link from "next/link";

const statusSteps: {
  status: OrderStatus;
  label: string;
  Icon: typeof CheckCircle2;
}[] = [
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

export default function OrderTrackingClient({
  initialOrder,
  returnState,
}: {
  initialOrder: Order;
  returnState?: "success" | "verifying" | "cancelled";
}) {
  const [order, setOrder] = useState(initialOrder);
  const [isConnected, setIsConnected] = useState(false);
  const [verificationSlow, setVerificationSlow] = useState(false);

  const isFinished =
    order.status === "completed" && order.payment_status === "paid";
  const paymentEnded =
    order.payment_status !== "paid" &&
    (order.payment_status === "failed" || order.status === "cancelled");
  const paymentNeedsReview =
    Boolean(order.requires_review) ||
    (order.payment_status === "paid" && order.status === "cancelled");

  useEffect(() => {
    if (isFinished) return;
    const unsubscribe = subscribeCustomerOrders(
      [initialOrder.id],
      (row) => setOrder((current) => ({ ...current, ...row })),
      setIsConnected,
    );
    let stopped = false;
    const refresh = async () => {
      try {
        const rows = await getCustomerOrders([initialOrder.id]);
        if (!stopped && rows[0]) {
          setOrder(rows[0]);
          setIsConnected(true);
        }
      } catch {
        if (!stopped) setIsConnected(false);
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 3000);
    return () => {
      stopped = true;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [initialOrder.id, isFinished]);

  useEffect(() => {
    if (
      initialOrder.payment_method !== "midtrans" ||
      !returnState ||
      order.payment_status !== "pending"
    )
      return;
    let cancelled = false;
    let attempts = 0;
    const checkStatus = async () => {
      if (cancelled) return;
      attempts += 1;
      await fetch("/api/payments/midtrans/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: initialOrder.id }),
      }).catch(() => null);
      if (!cancelled && attempts >= 15) setVerificationSlow(true);
    };
    void checkStatus();
    const interval = window.setInterval(() => {
      if (attempts < 15) void checkStatus();
      else window.clearInterval(interval);
    }, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [
    initialOrder.id,
    initialOrder.payment_method,
    order.payment_status,
    returnState,
  ]);

  const currentRank = statusRank[order.status];
  const showPaymentState =
    initialOrder.payment_method === "midtrans" &&
    (Boolean(returnState) || paymentEnded || paymentNeedsReview);
  const statusCopy = useMemo(() => {
    if (order.status === "completed")
      return "Pesanan sudah selesai. Terima kasih sudah mampir!";
    if (order.status === "ready")
      return "Pesananmu siap disajikan. Silakan ambil di counter.";
    if (order.status === "processing")
      return "Barista dan kitchen sedang menyiapkan pesananmu.";
    if (order.status === "cancelled")
      return "Pesanan ini dibatalkan. Hubungi kasir bila perlu bantuan.";
    return "Pesanan sudah diterima dan akan segera diproses.";
  }, [order.status]);

  return (
    <main className="min-h-screen bg-brand-paper px-4 py-6 text-brand-dark">
      <div className="mx-auto max-w-md space-y-5">
        {showPaymentState && (
          <section
            aria-live="polite"
            className="rounded-3xl bg-white px-5 py-6 shadow-[0_12px_32px_rgba(0,0,0,0.06)] sm:px-7"
          >
            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-4 sm:text-left">
              <OrderStatusArtwork
                state={
                  order.payment_status === "paid"
                    ? "paid"
                    : paymentEnded || returnState === "cancelled"
                      ? "incomplete"
                      : "verifying"
                }
              />
              <div className="min-w-0 pb-1">
                {order.payment_status === "paid" ? (
                  <>
                    <h1 className="text-xl font-bold tracking-tight text-brand-dark">
                      {paymentNeedsReview
                        ? "Pembayaran perlu diperiksa"
                        : "Pembayaran berhasil"}
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                      {paymentNeedsReview
                        ? "Pembayaran diterima untuk pesanan yang sudah dibatalkan. Hubungi kasir untuk tindak lanjut."
                        : "Pembayaran sudah diterima. Pantau pesananmu dan cetak struk di bawah."}
                    </p>
                  </>
                ) : paymentEnded || returnState === "cancelled" ? (
                  <>
                    <h1 className="text-xl font-bold tracking-tight text-brand-dark">
                      {paymentEnded
                        ? "Pembayaran berakhir"
                        : "Pembayaran belum selesai"}
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                      {paymentEnded
                        ? "Pembayaran gagal atau kedaluwarsa dan pesanan dibatalkan. Pilih menu lagi untuk membuat pesanan baru."
                        : "Pesananmu tersimpan. Periksa status pembayaran sebelum mencoba lagi."}
                    </p>
                    <Link
                      href={paymentEnded ? "/menu" : `/payment/${order.id}`}
                      className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brand-red px-5 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2"
                    >
                      {paymentEnded ? "Buat pesanan baru" : "Lihat pembayaran"}
                    </Link>
                  </>
                ) : (
                  <>
                    <h1 className="text-xl font-bold tracking-tight text-brand-dark">
                      Pembayaran sedang diverifikasi
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">
                      Pesananmu sudah tercatat. Kami menunggu konfirmasi
                      pembayaran otomatis. Jangan bayar ulang dulu.
                    </p>
                    {verificationSlow && (
                      <p className="mt-2 text-sm text-neutral-600">
                        Belum ada konfirmasi. Muat ulang halaman ini nanti atau
                        hubungi kasir dengan nomor pesanan di bawah.
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        )}
        <section className="rounded-3xl bg-white p-6 text-center shadow-[0_18px_50px_rgba(0,0,0,0.08)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-blush text-brand-red">
            <Coffee className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-red/70">
            Dom Social Hub
          </p>
          {showPaymentState ? (
            <h2 className="mt-2 text-xl font-bold">Status Pesanan</h2>
          ) : (
            <h1 className="mt-2 text-xl font-bold">Status Pesanan</h1>
          )}
          <p className="mt-1 text-sm text-neutral-500">{order.order_number}</p>
          <p className="mt-4 text-sm leading-6 text-neutral-600">
            {statusCopy}
          </p>
          <div
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-blush px-3 py-1.5 text-xs font-semibold text-brand-red"
            aria-live="polite"
          >
            <span
              className={`size-2 rounded-full ${isConnected ? "bg-brand-red" : "bg-brand-silver"}`}
            />
            {isFinished
              ? "Pesanan selesai"
              : isConnected
                ? "Pembaruan otomatis aktif"
                : "Menyambungkan pembaruan"}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.08)]">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-bold">Perjalanan Pesanan</h2>
            <span className="text-xs font-medium text-neutral-500">
              {isFinished
                ? "Status akhir"
                : isConnected
                  ? "Status langsung"
                  : "Status terakhir tersimpan"}
            </span>
          </div>
          <div className="space-y-5">
            {statusSteps.map(({ status, label, Icon }, index) => {
              const active = statusRank[status] <= currentRank;
              const current = status === order.status;
              return (
                <div
                  key={status}
                  aria-current={current ? "step" : undefined}
                  className="relative flex min-h-[3.75rem] items-center gap-4"
                >
                  {index < statusSteps.length - 1 && (
                    <span
                      data-done={statusRank[status] < currentRank}
                      className="order-step-connector absolute left-[19px] top-10 h-10 w-[2px] bg-brand-silver/70"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${active ? "bg-brand-red text-white" : "bg-brand-blush text-brand-red/35"} ${current ? "ring-4 ring-brand-blush" : ""}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p
                      className={`text-sm ${active ? "font-semibold text-brand-dark" : "text-neutral-400"}`}
                    >
                      {label}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {current
                        ? "Status saat ini"
                        : active
                          ? "Selesai"
                          : "Menunggu"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 shadow-[0_18px_50px_rgba(0,0,0,0.08)]">
          <div className="flex items-center gap-2">
            <Clock3 className="size-5 text-brand-red" aria-hidden="true" />
            <h2 className="font-bold">Ringkasan</h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Customer</span>
              <span className="font-semibold">
                {order.customer_name || "Walk In Customer"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Meja</span>
              <span className="font-semibold">
                {order.table_number || "Take away"}
              </span>
            </div>
            <div className="flex justify-between border-t border-black/5 pt-3">
              <span className="text-neutral-500">Total</span>
              <span className="font-bold text-brand-red">
                {formatCurrency(order.total_amount)}
              </span>
            </div>
          </div>
        </section>

        <ReceiptCard order={order} showHome compactMobile />
      </div>
    </main>
  );
}
