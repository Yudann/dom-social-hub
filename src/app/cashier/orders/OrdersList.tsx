"use client";

import { useMemo, useState } from "react";
import OrderActions from "./OrderActions";
import { Order } from "@/types/order";
import { useStaffOrderRefresh } from "@/hooks/useStaffOrderRefresh";

const paymentLabels: Record<string, string> = {
  cash: "Bayar di kasir · tunai",
  transfer: "Transfer manual",
  qris: "QRIS manual",
  xendit: "Xendit (histori)",
  midtrans: "Bayar sekarang · online",
  pending: "Belum dipilih",
  bca_va: "Transfer bank",
  debit_card: "Kartu debit",
};
const statusLabels: Record<string, string> = {
  pending: "Belum bayar",
  paid: "Lunas",
  failed: "Gagal",
};

export default function OrdersList({
  orders,
  dateFrom,
  dateTo,
  source,
  method,
  totalRevenue,
  paidCount,
  totalCount,
  scope,
}: {
  orders: Order[];
  dateFrom: string;
  dateTo: string;
  source: string;
  method: string;
  totalRevenue: number;
  paidCount: number;
  totalCount: number;
  scope: string;
}) {
  const connection = useStaffOrderRefresh("cashier-orders-list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [payment, setPayment] = useState("all");

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesQuery =
        !normalizedQuery ||
        order.order_number.toLowerCase().includes(normalizedQuery) ||
        (order.customer_name || "").toLowerCase().includes(normalizedQuery) ||
        (order.table_number || "").toLowerCase().includes(normalizedQuery);
      const matchesStatus = status === "all" || order.status === status;
      const matchesPayment =
        payment === "all" || order.payment_status === payment;
      return matchesQuery && matchesStatus && matchesPayment;
    });
  }, [orders, payment, query, status]);

  return (
    <>
      {connection === "recovering" && (
        <p role="status" className="mt-3 text-sm">
          Pembaruan langsung terputus. Daftar diperiksa berkala dan saat kembali
          ke tab ini.
        </p>
      )}
      <div className="mt-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[1fr_auto_auto]">
        <form method="get" className="contents">
          <div className="flex flex-wrap items-center gap-2 md:col-span-3">
            <label className="text-sm font-medium" htmlFor="from">
              Dari
            </label>
            <input
              id="from"
              name="from"
              type="date"
              defaultValue={dateFrom}
              className="h-11 rounded-xl border px-3"
            />
            <label className="text-sm font-medium" htmlFor="to">
              Sampai
            </label>
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={dateTo}
              className="h-11 rounded-xl border px-3"
            />
            <select
              name="source"
              defaultValue={source}
              aria-label="Filter sumber order"
              className="h-11 rounded-xl border px-3"
            >
              <option value="">Semua sumber</option>
              <option value="customer">QR / Customer</option>
              <option value="cashier">Kasir / POS</option>
            </select>
            <select
              name="method"
              defaultValue={method}
              aria-label="Filter metode pembayaran"
              className="h-11 rounded-xl border px-3"
            >
              <option value="">Semua metode bayar</option>
              <option value="cash">Tunai</option>
              <option value="transfer">Transfer</option>
              <option value="qris">QRIS manual</option>
              <option value="midtrans">Midtrans Snap</option>
              <option value="xendit">Xendit (histori)</option>
              <option value="bca_va">BCA VA</option>
              <option value="debit_card">Kartu debit</option>
            </select>
            <button
              type="submit"
              className="h-11 rounded-xl bg-brand-ink px-4 text-sm font-semibold text-white"
            >
              Terapkan filter
            </button>
            <select
              name="scope"
              defaultValue={scope}
              aria-label="Jenis data pesanan"
              className="h-11 rounded-xl border px-3"
            >
              <option value="operational">Operasional</option>
              <option value="test">Uji / sandbox</option>
              <option value="all">Semua termasuk uji</option>
            </select>
            {(dateFrom || dateTo || source || method) && (
              <a
                href="/cashier/orders"
                className="text-sm text-muted-foreground underline"
              >
                Reset
              </a>
            )}
          </div>
        </form>
      </div>

      <p className="mt-3 text-sm text-muted-foreground">
        {scope === "operational"
          ? "Data operasional; transaksi uji dikecualikan."
          : "Termasuk data uji/sandbox; nominal simulasi bukan penerimaan uang nyata."}
        {totalCount > orders.length &&
          ` Daftar menampilkan ${orders.length} dari ${totalCount} pesanan; ringkasan tetap lengkap. Gunakan navigasi halaman untuk pesanan lainnya. Pencarian seluruh periode tersedia di atas.`}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Total order</p>
          <p className="mt-1 text-2xl font-bold">{totalCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Order lunas</p>
          <p className="mt-1 text-2xl font-bold">{paidCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Omzet lunas</p>
          <p className="mt-1 text-2xl font-bold">
            Rp{totalRevenue.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-[1fr_auto_auto]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Saring cepat halaman ini..."
          aria-label="Saring cepat halaman ini"
          className="h-11 rounded-xl border px-3 outline-none focus:ring-2 focus:ring-brand-ink/20"
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter status order"
          className="h-11 rounded-xl border px-3"
        >
          <option value="all">Semua status</option>
          <option value="pending">Pending</option>
          <option value="processing">Diproses</option>
          <option value="ready">Siap disajikan</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
        <select
          value={payment}
          onChange={(event) => setPayment(event.target.value)}
          aria-label="Filter status pembayaran"
          className="h-11 rounded-xl border px-3"
        >
          <option value="all">Semua pembayaran</option>
          <option value="pending">Belum bayar</option>
          <option value="paid">Lunas</option>
          <option value="failed">Gagal</option>
        </select>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        Menampilkan {filtered.length} dari {orders.length} order
      </p>

      <div className="mt-3 space-y-4">
        {filtered.length === 0 && (
          <div className="rounded-3xl bg-white p-8 text-center text-muted-foreground shadow-sm">
            Order tidak ditemukan.
          </div>
        )}
        {filtered.map((order) => (
          <div key={order.id} className="rounded-3xl bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold">
                  {order.order_number}
                  {order.pager_number ? " · Pager " + order.pager_number : ""}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {order.customer_name || "Walk In"}
                </p>
                <p className="mt-1 font-semibold">
                  Rp{order.total_amount.toLocaleString("id-ID")}
                </p>
                <p className="text-sm">
                  Pembayaran:{" "}
                  {paymentLabels[order.payment_method ?? ""] ||
                    order.payment_method ||
                    "-"}{" "}
                  (
                  {statusLabels[order.payment_status ?? ""] ||
                    order.payment_status ||
                    "Belum bayar"}
                  )
                </p>
                <p className="text-sm">
                  Meja: {order.table_number || "Take away"}
                </p>
              </div>
              <OrderActions
                id={order.id}
                status={order.status}
                paymentStatus={order.payment_status}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
