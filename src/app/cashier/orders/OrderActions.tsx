"use client";

import { updateOrderStatus } from "@/services/order.service";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { OrderStatus } from "@/types/order";

export default function OrderActions({
  id,
  status,
  paymentStatus,
}: {
  id: string;
  status: OrderStatus;
  paymentStatus?: string;
}) {
  const router = useRouter();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function update(status: OrderStatus) {
    setBusy(true);
    setError("");
    try {
      await updateOrderStatus(id, status);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Status gagal diperbarui.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {error && (
        <p role="alert" className="w-full text-sm text-red-700">
          {error}
        </p>
      )}
      {paymentStatus !== "paid" && (
        <Button
          size="sm"
          onClick={() => router.push(`/cashier/payment?order=${id}`)}
        >
          Konfirmasi Bayar
        </Button>
      )}

      {paymentStatus === "paid" && status === "pending" && (
        <Button size="sm" disabled={busy} onClick={() => update("processing")}>
          Proses
        </Button>
      )}

      {status === "processing" && (
        <Button size="sm" disabled={busy} onClick={() => update("ready")}>
          Siap Sajikan
        </Button>
      )}

      {status === "ready" && (
        <Button size="sm" disabled={busy} onClick={() => update("completed")}>
          Selesai
        </Button>
      )}
    </div>
  );
}
