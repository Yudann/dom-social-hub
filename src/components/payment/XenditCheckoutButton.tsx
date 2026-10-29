"use client";

import { useState } from "react";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function XenditCheckoutButton({
  orderId,
  label = "Bayar dengan Xendit",
  className,
}: {
  orderId: string;
  label?: string;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function startPayment() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/payments/xendit/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = (await response.json()) as { redirectUrl?: string; message?: string };
      if (response.status === 409 && result.message?.includes("sudah dibayar")) {
        router.replace(`/orders/${orderId}?payment=success`);
        return;
      }
      if (!response.ok || !result.redirectUrl) {
        throw new Error(result.message || "Pembayaran belum dapat dimulai.");
      }

      window.location.assign(result.redirectUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pembayaran belum dapat dimulai.");
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <Button onClick={() => void startPayment()} disabled={loading} className={className}>
        {loading ? <LoaderCircle className="mr-2 size-4 animate-spin" aria-hidden="true" /> : <ArrowUpRight className="mr-2 size-4" aria-hidden="true" />}
        {loading ? "Menyiapkan pembayaran..." : label}
      </Button>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
