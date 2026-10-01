"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { confirmPayment } from "@/services/order.service";
import { useRouter } from "next/navigation";
import { Order } from "@/types/order";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentFooterBar({ order }: { order: Order }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function handlePaid() {
    try {
      setLoading(true);
      setError("");
      await confirmPayment(order.id, order.payment_method ?? "cash");
      router.push(`/order-success/${order.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pembayaran gagal diproses");
      setLoading(false);
    }
  }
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

          <Button
            onClick={handlePaid}
            disabled={loading}
            className="rounded-2xl px-6"
          >
            {loading ? "Memproses..." : "Saya Sudah Bayar"}
          </Button>
        </div>
      </div>
      {error && (
        <p className="mx-auto max-w-6xl px-4 pb-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
