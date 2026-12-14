"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
export default function OrderDecisionForm({
  orderId,
  review,
  sandbox,
  paymentStatus,
}: {
  orderId: string;
  review: boolean;
  sandbox: boolean;
  paymentStatus: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const request = useRef<{ fingerprint: string; key: string } | null>(null);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const payload = {
      orderId,
      action: String(fields.get("action")),
      reason: String(fields.get("reason")),
      reference: String(fields.get("reference")),
    };
    if (
      !window.confirm(
        "Catat keputusan ini? Pembayaran dan stok tetap; tindakan dana/pemenuhan harus sudah ditangani terpisah.",
      )
    )
      return;
    const fingerprint = JSON.stringify(payload);
    if (request.current?.fingerprint !== fingerprint)
      request.current = { fingerprint, key: crypto.randomUUID() };
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/order-decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, requestKey: request.current.key }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Keputusan belum tersimpan.");
      setMessage(
        "Keputusan tercatat. Pembayaran, tagihan, dan saldo stok tidak berubah.",
      );
      form.reset();
      request.current = null;
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Koneksi gagal. Coba kembali dengan data yang sama; permintaan tidak dicatat dua kali.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <details className="mt-3 max-w-md">
      <summary className="cursor-pointer py-3 font-medium underline">
        Catat keputusan pengelola
      </summary>
      <form onSubmit={submit} className="space-y-3">
        <label className="block">
          Tindakan
          <select
            name="action"
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
            disabled={saving}
          >
            <option value="note">
              Catatan pemeriksaan / hasil belum pasti
            </option>
            {review && paymentStatus === "paid" && (
              <option value="resolve">
                Penanganan review lunas selesai di luar sistem
              </option>
            )}
            {!review && paymentStatus === "paid" && (
              <option value="reopen">Buka pemeriksaan kembali</option>
            )}
            <option value="classify_test">
              Klasifikasikan sebagai data uji
            </option>
            {!sandbox && (
              <option value="classify_operational">
                Klasifikasikan sebagai operasional
              </option>
            )}
          </select>
        </label>
        <label className="block">
          Alasan / penanganan
          <textarea
            name="reason"
            required
            minLength={10}
            maxLength={2000}
            disabled={saving}
            className="mt-1 min-h-24 w-full rounded-xl border p-3"
          />
        </label>
        <label className="block">
          Referensi bukti (wajib untuk tutup review)
          <input
            name="reference"
            maxLength={300}
            disabled={saving}
            className="mt-1 min-h-11 w-full rounded-xl border px-3"
          />
        </label>
        <p className="text-xs text-neutral-600">
          Jangan masukkan secret atau data pribadi. Ini pencatatan penanganan,
          bukan refund atau perintah mengulang pesanan.
        </p>
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan…" : "Simpan keputusan"}
        </Button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
