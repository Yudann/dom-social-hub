"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Order } from "@/types/order";
import MidtransCheckoutButton from "@/components/payment/MidtransCheckoutButton";
import { useEffect, useState } from "react";
import { subscribeCustomerOrders } from "@/lib/customer-order-events";
import { getCustomerOrders } from "@/services/order.service";
import { useRouter } from "next/navigation";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentFooterBar({ order }: { order: Order }) {
  const [paymentStatus, setPaymentStatus] = useState(
    order.payment_status ?? "pending",
  );
  const router = useRouter();

  useEffect(() => {
    if (order.payment_method !== "midtrans") return;
    if (paymentStatus === "paid") {
      router.replace(`/orders/${order.id}?payment=success`);
      return;
    }
    const unsubscribe = subscribeCustomerOrders([order.id], (row) => {
      if (row.payment_status) setPaymentStatus(row.payment_status);
    });
    const checkStatus = async () => {
      const rows = await getCustomerOrders([order.id]).catch(() => []);
      if (rows[0]?.payment_status) setPaymentStatus(rows[0].payment_status);
    };
    void checkStatus();
    const interval = window.setInterval(() => {
      void checkStatus();
    }, 3000);
    return () => {
      unsubscribe();
      window.clearInterval(interval);
    };
  }, [order.id, order.payment_method, paymentStatus, router]);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs text-muted-foreground">Total Pembayaran</p>
          <p className="text-lg font-semibold">
            {formatCurrency(order.total_amount ?? 0)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" className="rounded-2xl">
            <Link href={`/orders/${order.id}`}>Lihat Status</Link>
          </Button>

          {order.payment_method === "midtrans" &&
            paymentStatus !== "paid" &&
            paymentStatus !== "failed" &&
            order.status !== "cancelled" && (
              <MidtransCheckoutButton
                orderId={order.id}
                label={
                  paymentStatus === "failed"
                    ? "Coba pembayaran lagi"
                    : "Lanjut ke pembayaran"
                }
                className="rounded-2xl px-6"
              />
            )}
        </div>
      </div>
      {order.payment_method === "xendit" && (
        <p className="px-4 pb-3 text-sm">
          Pembayaran Xendit historis. Hubungi kasir untuk memeriksa status
          transaksi lama.
        </p>
      )}
      {order.payment_method === "midtrans" && (
        <p
          className="mx-auto max-w-6xl px-4 pb-3 text-right text-xs text-muted-foreground"
          aria-live="polite"
        >
          {paymentStatus === "paid"
            ? "Pembayaran berhasil diterima."
            : "Status pembayaran akan diperbarui otomatis."}
        </p>
      )}
    </div>
  );
}
