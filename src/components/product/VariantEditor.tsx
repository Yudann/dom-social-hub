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
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  async function save(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setMessage("");
    try {
      const name = String(values.get("name") || "").trim();
      const adjustment = Number(values.get("price"));
      if (
        !name ||
        name.length > 80 ||
        !Number.isSafeInteger(adjustment) ||
        adjustment < 0 ||
        adjustment > 2147483647
      )
        throw new Error("Nama dan tambahan harga tidak valid.");
      const query = id
        ? supabase
            .from("product_variants")
            .update({ name, price_adjustment: adjustment })
            .eq("id", id)
            .eq("product_id", productId)
        : supabase.from("product_variants").insert({
            product_id: productId,
            name,
            price_adjustment: adjustment,
          });
      const { data, error } = await query.select().single();
      if (error) throw error;
      setRows((old) =>
        id ? old.map((row) => (row.id === id ? data : row)) : [...old, data],
      );
      if (id) setEditing(null);
      else form.reset();
      setMessage(
        id
          ? "Varian disimpan. Transaksi sebelumnya tetap memakai nama dan harga saat pemesanan."
          : "Varian ditambahkan.",
      );
    } catch {
      setMessage(
        "Varian gagal disimpan. Periksa koneksi, akses admin, nama unik, dan harga.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function toggle(row: Variant) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await supabase
        .from("product_variants")
        .update({ active: !row.active })
        .eq("id", row.id)
        .eq("product_id", productId)
        .select()
        .single();
      if (error) throw error;
      setRows((old) => old.map((v) => (v.id === row.id ? data : v)));
      setMessage(data.active ? "Varian diaktifkan." : "Varian dinonaktifkan.");
    } catch {
      setMessage("Varian gagal diperbarui. Periksa koneksi dan akses admin.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 border-t pt-5">
      <h2 className="font-semibold">Varian menu</h2>
      <p className="text-xs text-neutral-600">
        Stok dibagi dengan produk utama. Varian dinonaktifkan tanpa menghapus
        snapshot transaksi.
      </p>
      {rows.length === 0 && (
        <p className="text-sm text-neutral-600">
          Belum ada varian. Pelanggan dapat memesan menu utama.
        </p>
      )}
      {rows.map((row) => (
        <div key={row.id} className="rounded-xl bg-neutral-50 p-3">
          {editing === row.id ? (
            <form onSubmit={(event) => void save(event, row.id)}>
              <fieldset
                disabled={busy}
                className="flex min-w-0 flex-wrap items-end gap-3"
              >
                <label className="min-w-0 flex-1 text-sm">
                  Nama varian
                  <input
                    name="name"
                    required
                    maxLength={80}
                    defaultValue={row.name}
                    autoFocus
                    className="mt-1 h-11 w-full rounded-lg border bg-white px-3"
                  />
                </label>
                <label className="text-sm">
                  Tambahan harga (Rp)
                  <input
                    name="price"
                    type="number"
                    min={0}
                    max={2147483647}
                    step={1}
                    required
                    defaultValue={row.price_adjustment}
                    className="mt-1 h-11 w-36 rounded-lg border bg-white px-3"
                  />
                </label>
                <Button type="submit" className="min-h-11">
                  {busy ? "Menyimpan…" : "Simpan varian"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setEditing(null)}
                >
                  Batal
                </Button>
              </fieldset>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="min-w-0 break-words">
                {row.name} · +Rp{row.price_adjustment.toLocaleString("id-ID")}
                <span className="ml-2 text-xs text-neutral-600">
                  {row.active ? "Aktif" : "Nonaktif"}
                </span>
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  disabled={busy}
                  aria-label={`Ubah varian ${row.name}`}
                  onClick={() => {
                    setEditing(row.id);
                    setMessage("");
                  }}
                >
                  Ubah
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => void toggle(row)}
                >
                  {row.active ? "Nonaktifkan" : "Aktifkan"}
                </Button>
              </div>
            </div>
          )}
        </div>
      ))}
      <form onSubmit={(event) => void save(event)}>
        <fieldset
          disabled={busy || editing !== null}
          className="flex min-w-0 flex-col gap-2 sm:flex-row"
        >
          <input
            name="name"
            aria-label="Nama varian"
            required
            maxLength={80}
            placeholder="Contoh: ukuran besar"
            className="h-11 w-full min-w-0 rounded-lg border px-3 sm:flex-1"
          />
          <input
            name="price"
            aria-label="Tambahan harga varian"
            type="number"
            min={0}
            max={2147483647}
            step={1}
            required
            placeholder="Tambahan harga"
            className="h-11 w-full rounded-lg border px-3 sm:w-40"
          />
          <Button type="submit" className="min-h-11">
            Tambah varian
          </Button>
        </fieldset>
      </form>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
