"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentFooterBar({ order }: { order: any }) {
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
          <Button asChild variant="outline" className="rounded-2xl">
            <Link href={`/orders/${order.id}`}>Lihat Status</Link>
          </Button>

          <Button asChild className="rounded-2xl px-6">
            <Link href={`/order-success/${order.id}`}>Saya Sudah Bayar</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
