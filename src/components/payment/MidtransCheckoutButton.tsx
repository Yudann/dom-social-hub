"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options: {
          onSuccess: () => void;
          onPending: () => void;
          onError: () => void;
          onClose: () => void;
        },
      ) => void;
    };
  }
}
let scriptPromise: Promise<void> | undefined;
async function loadSnap() {
  if (window.snap) return;
  if (!scriptPromise)
    scriptPromise = new Promise((resolve, reject) => {
      if (!process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY)
        return reject(new Error("Pembayaran sandbox belum dikonfigurasi."));
      const script = document.createElement("script");
      script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      script.dataset.clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        scriptPromise = undefined;
        reject(new Error("Snap belum dapat dimuat. Periksa koneksi."));
      };
      document.body.appendChild(script);
    });
  await scriptPromise;
}
export default function MidtransCheckoutButton({
  orderId,
  label = "Bayar sekarang",
  className,
}: {
  orderId: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function verify() {
    await fetch("/api/payments/midtrans/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }).catch(() => null);
    setLoading(false);
    router.push("/orders/" + orderId + "?payment=verifying");
    router.refresh();
  }
  async function pay() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      await loadSnap();
      const response = await fetch("/api/payments/midtrans/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = await response.json();
      if (!response.ok || !data.token)
        throw new Error(data.message || "Pembayaran belum dapat dimulai.");
      if (!window.snap) throw new Error("Snap belum siap.");
      window.snap.pay(data.token, {
        onSuccess: () => void verify(),
        onPending: () => void verify(),
        onError: () => void verify(),
        onClose: () => void verify(),
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Pembayaran belum dapat dimulai.",
      );
      setLoading(false);
    }
  }
  return (
    <div>
      <Button
        onClick={() => void pay()}
        disabled={loading}
        className={className}
      >
        {loading ? "Menunggu pembayaran…" : label}
      </Button>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
