"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
export default function StockAdjustment({ productId }: { productId: string }) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          delta: Number(values.get("delta")),
          reason: values.get("reason"),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMessage("Stok tersimpan.");
      form.reset();
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Perubahan stok, negatif untuk keluar"
          name="delta"
          type="number"
          min="-1000000"
          max="1000000"
          step="1"
          required
          placeholder="+ / − jumlah"
          className="h-11 w-32 rounded-lg border px-3"
        />
        <input
          aria-label="Alasan penyesuaian"
          name="reason"
          required
          minLength={3}
          maxLength={200}
          placeholder="Alasan perubahan"
          className="h-11 min-w-40 rounded-lg border px-3"
        />
        <Button disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</Button>
      </div>
      {message && (
        <p role="status" className="text-xs">
          {message}
        </p>
      )}
    </form>
  );
}
