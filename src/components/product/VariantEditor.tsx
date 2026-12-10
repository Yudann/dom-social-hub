"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import type { Variant } from "@/lib/cart-items";
export default function VariantEditor({
  productId,
  initial,
}: {
  productId: string;
  initial: Variant[];
}) {
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const name = String(values.get("name") || "").trim();
      const adjustment = Number(values.get("price"));
      if (!name || !Number.isSafeInteger(adjustment) || adjustment < 0)
        throw new Error("Nama dan tambahan harga tidak valid.");
      const { data, error } = await supabase
        .from("product_variants")
        .insert({ product_id: productId, name, price_adjustment: adjustment })
        .select()
        .single();
      if (error) throw error;
      setRows((old) => [...old, data]);
      form.reset();
      setMessage("Varian ditambahkan.");
    } catch {
      setMessage("Varian gagal ditambahkan. Periksa nama unik dan harga.");
    } finally {
      setBusy(false);
    }
  }
  async function toggle(row: Variant) {
    setBusy(true);
    setMessage("");
    const { error } = await supabase
      .from("product_variants")
      .update({ active: !row.active })
      .eq("id", row.id);
    if (error) setMessage("Varian gagal diperbarui.");
    else
      setRows((old) =>
        old.map((v) => (v.id === row.id ? { ...v, active: !v.active } : v)),
      );
    setBusy(false);
  }
  return (
    <section className="space-y-3 border-t pt-5">
      <h2 className="font-semibold">Varian menu</h2>
      <p className="text-xs text-neutral-600">
        Stok dibagi dengan produk utama. Varian dinonaktifkan tanpa menghapus
        snapshot transaksi.
      </p>
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex items-center justify-between gap-3 rounded-xl bg-neutral-50 p-3"
        >
          <span>
            {row.name} · +Rp{row.price_adjustment.toLocaleString("id-ID")}
          </span>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => void toggle(row)}
          >
            {row.active ? "Nonaktifkan" : "Aktifkan"}
          </Button>
        </div>
      ))}
      <form onSubmit={create} className="flex flex-wrap gap-2">
        <input
          name="name"
          aria-label="Nama varian"
          required
          maxLength={80}
          placeholder="Contoh: ukuran besar"
          className="h-11 rounded-lg border px-3"
        />
        <input
          name="price"
          aria-label="Tambahan harga varian"
          type="number"
          min={0}
          step={1}
          required
          placeholder="Tambahan harga"
          className="h-11 w-40 rounded-lg border px-3"
        />
        <Button disabled={busy}>Tambah varian</Button>
      </form>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
