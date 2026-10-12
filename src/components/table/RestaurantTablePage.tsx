"use client";

import { FormEvent, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Notification from "@/components/ui/Notification";
import { createRestaurantTable, deleteRestaurantTable, isRestaurantTableStatus, updateRestaurantTable } from "@/services/restaurant-table.service";
import { RestaurantTable, RestaurantTableStatus } from "@/types/restaurant-table";

const statusLabels: Record<RestaurantTableStatus, string> = {
  available: "Tersedia",
  occupied: "Terisi",
  inactive: "Nonaktif",
};

export default function RestaurantTablePage({ tables }: { tables: RestaurantTable[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tableNumber = Number(form.get("table_number"));
    const capacity = Number(form.get("capacity"));
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || !Number.isInteger(capacity) || capacity < 1) {
      setError("Nomor meja dan kapasitas harus berupa angka positif.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createRestaurantTable({ table_number: tableNumber, capacity, status: "available" });
      event.currentTarget.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Meja gagal ditambahkan.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(table: RestaurantTable, value: string) {
    if (!isRestaurantTableStatus(value)) return;
    setError("");
    try {
      await updateRestaurantTable(table.id, { status: value });
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status meja gagal diubah.");
    }
  }

  async function remove(table: RestaurantTable) {
    if (!window.confirm(`Hapus meja ${table.table_number}?`)) return;
    setError("");
    try {
      await deleteRestaurantTable(table.id);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Meja gagal dihapus.");
    }
  }

  async function copyLink(tableNumber: number) {
    const url = `${window.location.origin}/menu?table=${tableNumber}`;
    await navigator.clipboard.writeText(url);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-green/70">Hardy Floor Plan</p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.04em]">Meja restoran</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kelola meja dan salin link self-order untuk ditempatkan pada QR meja.</p>
      </header>

      {error && <Notification type="error" message={error} />}

      <form onSubmit={create} className="grid gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="space-y-2 text-sm font-semibold">Nomor meja<Input name="table_number" type="number" min="1" placeholder="Contoh: 12" required /></label>
        <label className="space-y-2 text-sm font-semibold">Kapasitas<Input name="capacity" type="number" min="1" defaultValue="4" required /></label>
        <Button type="submit" disabled={saving} className="h-10 gap-2 rounded-full bg-brand-green hover:bg-brand-deep"><Plus className="size-4" />{saving ? "Menyimpan..." : "Tambah meja"}</Button>
      </form>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => (
          <article key={table.id} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-green/70">Table</p><h2 className="mt-1 text-2xl font-bold">Meja {table.table_number}</h2><p className="mt-1 text-sm text-muted-foreground">Kapasitas {table.capacity} orang</p></div>
              <button type="button" onClick={() => void remove(table)} aria-label={`Hapus meja ${table.table_number}`} className="rounded-full p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
            </div>
            <select value={table.status} onChange={(event) => void changeStatus(table, event.target.value)} className="mt-5 h-10 w-full rounded-full border border-black/10 bg-brand-cream px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-brand-green/30" aria-label={`Status meja ${table.table_number}`}>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <button type="button" onClick={() => void copyLink(table.table_number)} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-brand-green/30 text-sm font-bold text-brand-green hover:bg-brand-mint"><Copy className="size-4" /> Salin link QR self-order</button>
          </article>
        ))}
      </section>
      {tables.length === 0 && <div className="rounded-3xl border border-dashed border-brand-green/20 bg-white p-12 text-center text-sm text-muted-foreground">Belum ada meja. Tambahkan nomor meja pertama untuk mulai self-order.</div>}
    </div>
  );
}
