"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VerifyPaymentButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  async function verify() {
    if (loading) return;
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/payments/midtrans/status", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      if (!response.ok) throw new Error("Status belum dapat dipastikan. Periksa dashboard sandbox provider; jangan membuat pembayaran baru.");
      setMessage("Status provider diperiksa. Penanda review tetap memerlukan keputusan pengelola.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Pemeriksaan gagal. Coba lagi.");
    } finally { setLoading(false); }
  }
  return <div>
    <button type="button" disabled={loading} onClick={() => void verify()} className="min-h-11 rounded-xl border px-3 font-medium disabled:opacity-50">
      {loading ? "Memeriksa…" : "Periksa status provider"}
    </button>
    {message && <p role="status" className="mt-2 max-w-xs text-sm">{message}</p>}
  </div>;
}
