"use client";

import { FormEvent, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import QRCode from "qrcode";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Notification from "@/components/ui/Notification";
import {
  createRestaurantTable,
  deleteRestaurantTable,
  isRestaurantTableStatus,
  updateRestaurantTable,
} from "@/services/restaurant-table.service";
import {
  RestaurantTable,
  RestaurantTableStatus,
} from "@/types/restaurant-table";

const statusLabels: Record<RestaurantTableStatus, string> = {
  available: "Tersedia",
  occupied: "Terisi",
  inactive: "Nonaktif",
};

export default function RestaurantTablePage({
  tables,
}: {
  tables: RestaurantTable[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [qrPreview, setQrPreview] = useState<{
    tableNumber: number;
    url: string;
    dataUrl: string;
  } | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const tableNumber = Number(form.get("table_number"));
    const capacity = Number(form.get("capacity"));
    if (
      !Number.isInteger(tableNumber) ||
      tableNumber < 1 ||
      !Number.isInteger(capacity) ||
      capacity < 1
    ) {
      setError("Nomor meja dan kapasitas harus berupa angka positif.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createRestaurantTable({
        table_number: tableNumber,
        capacity,
        status: "available",
      });
      element.reset();
      setNotice("Meja berhasil ditambahkan.");
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Meja gagal ditambahkan.",
      );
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
      setError(
        cause instanceof Error ? cause.message : "Status meja gagal diubah.",
      );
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
    setError("");
    setNotice("");
    try {
      const url = `${window.location.origin}/menu?table=${tableNumber}`;
      await navigator.clipboard.writeText(url);
      setNotice(`Tautan meja ${tableNumber} disalin.`);
    } catch {
      setError(
        "Tautan belum dapat disalin. Buka QR untuk melihat dan menyalin alamatnya secara manual.",
      );
    }
  }

  async function showQr(tableNumber: number) {
    setError("");
    try {
      const url = `${window.location.origin}/menu?table=${tableNumber}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 280,
        margin: 2,
        color: { dark: "#19191B", light: "#ffffff" },
      });
      setQrPreview({ tableNumber, url, dataUrl });
    } catch {
      setError(
        "QR belum dapat dibuat. Coba lagi; tautan meja tetap dapat digunakan.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-red/70">
          Dom Social Hub Floor Plan
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-[-0.04em]">
          Meja restoran
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Kelola meja dan salin link self-order untuk ditempatkan pada QR meja.
        </p>
      </header>

      {error && <Notification type="error" message={error} />}
      {notice && (
        <p role="status" className="rounded-xl bg-white p-3 text-sm">
          {notice}
        </p>
      )}

      <form
        onSubmit={create}
        className="grid gap-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="space-y-2 text-sm font-semibold">
          Nomor meja
          <Input
            name="table_number"
            type="number"
            min="1"
            placeholder="Contoh: 12"
            required
          />
        </label>
        <label className="space-y-2 text-sm font-semibold">
          Kapasitas
          <Input
            name="capacity"
            type="number"
            min="1"
            defaultValue="4"
            required
          />
        </label>
        <Button
          type="submit"
          disabled={saving}
          className="h-10 gap-2 rounded-full bg-brand-red hover:bg-brand-ink"
        >
          <Plus className="size-4" />
          {saving ? "Menyimpan..." : "Tambah meja"}
        </Button>
      </form>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => (
          <article
            key={table.id}
            className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-red/70">
                  Table
                </p>
                <h2 className="mt-1 text-2xl font-bold">
                  Meja {table.table_number}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Kapasitas {table.capacity} orang
                </p>
              </div>
              <button
                type="button"
                onClick={() => void remove(table)}
                aria-label={`Hapus meja ${table.table_number}`}
                className="rounded-full p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
            <select
              value={table.status}
              onChange={(event) => void changeStatus(table, event.target.value)}
              className="mt-5 h-10 w-full rounded-full border border-black/10 bg-brand-paper px-4 text-sm font-semibold outline-none focus:ring-2 focus:ring-brand-red/30"
              aria-label={`Status meja ${table.table_number}`}
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void copyLink(table.table_number)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-brand-red/30 text-xs font-bold text-brand-red hover:bg-brand-blush"
              >
                <Copy className="size-4" /> Salin link
              </button>
              <button
                type="button"
                onClick={() => void showQr(table.table_number)}
                className="inline-flex h-10 items-center justify-center rounded-full bg-brand-red text-xs font-bold text-white hover:bg-brand-ink"
              >
                Tampilkan QR
              </button>
            </div>
          </article>
        ))}
      </section>
      {tables.length === 0 && (
        <div className="rounded-3xl border border-dashed border-brand-red/20 bg-white p-12 text-center text-sm text-muted-foreground">
          Belum ada meja. Tambahkan nomor meja pertama untuk mulai self-order.
        </div>
      )}

      {qrPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/50 p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <h2 id="qr-title" className="text-xl font-bold">
              QR Meja {qrPreview.tableNumber}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Scan untuk membuka menu Dom Social Hub dengan meja otomatis
              terisi.
            </p>
            <Image
              src={qrPreview.dataUrl}
              alt={`QR self-order meja ${qrPreview.tableNumber}`}
              width={256}
              height={256}
              unoptimized
              className="mx-auto mt-5 size-64 rounded-xl border border-black/5 p-2"
            />
            <p className="mt-3 break-all text-xs text-muted-foreground">
              {qrPreview.url}
            </p>
            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 rounded-full"
                onClick={() => setQrPreview(null)}
              >
                Tutup
              </Button>
              <Button
                type="button"
                className="flex-1 rounded-full bg-brand-red hover:bg-brand-ink"
                onClick={() => window.print()}
              >
                Cetak
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
