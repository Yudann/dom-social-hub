"use client";

import Link from "next/link";
import { Order, OrderItem } from "@/types/order";
import BrandLogo from "@/components/brand/BrandLogo";

export default function ReceiptCard({
  order,
  showHome = false,
  compactMobile = false,
}: {
  order: Order;
  showHome?: boolean;
  compactMobile?: boolean;
}) {
  const containerClassName = compactMobile
    ? "rounded-none bg-transparent p-0 shadow-none sm:rounded-3xl sm:bg-white sm:p-6 sm:shadow-sm print:rounded-none print:bg-white print:p-0 print:shadow-none"
    : "rounded-3xl bg-white p-6 shadow-sm print:shadow-none";

  function downloadPdf() {
    window.print();
  }

  return (
    <div className={containerClassName}>
      <div className="text-center border-b pb-4">
        <BrandLogo className="mx-auto w-36" priority />
        <p className="text-sm text-muted-foreground">
          {order.payment_status === "paid"
            ? "Struk Pesanan"
            : "Ringkasan Pesanan"}
        </p>
      </div>

      <div className="mt-4 space-y-1 text-sm">
        {order.is_test && <p className="rounded-xl bg-brand-blush p-3 font-semibold">Transaksi uji / sandbox. Nominal simulasi bukan penerimaan uang nyata.</p>}
        <p>
          Order: <b>{order.order_number}</b>
        </p>
        <p>
          Customer: <b>{order.customer_name || "Walk In"}</b>
        </p>
        <p>
          Meja: <b>{order.table_number || "Take away"}</b>
        </p>
        {order.pager_number && (
          <p>
            Pager: <b>{order.pager_number}</b>
          </p>
        )}
        <p>
          Status: <b className="capitalize">{order.status}</b>
        </p>
        <p>
          Metode:{" "}
          <b>
            {order.payment_method === "midtrans"
              ? "Pembayaran online"
              : order.payment_method === "cash"
                ? "Bayar di kasir"
                : order.payment_method || "-"}
          </b>
        </p>
        {order.cash_received != null && (
          <>
            <p>
              Uang diterima:{" "}
              <b>Rp{order.cash_received.toLocaleString("id-ID")}</b>
            </p>
            <p>
              Kembalian:{" "}
              <b>Rp{(order.change_amount ?? 0).toLocaleString("id-ID")}</b>
            </p>
          </>
        )}
        {order.requires_review && (
          <p role="alert">
            Pembayaran memerlukan rekonsiliasi kasir karena pesanan sudah
            dibatalkan.
          </p>
        )}
        <p>
          Status pembayaran:{" "}
          <b>
            {order.payment_status === "paid"
              ? "Lunas"
              : order.payment_status === "failed"
                ? "Gagal"
                : "Belum lunas"}
          </b>
        </p>
      </div>

      <div className="my-5 border-t pt-4 space-y-3">
        {(order.items || order.order_items || []).map((item: OrderItem) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span>
              {item.product_name || item.product?.name}
              {item.variant_name ? " · " + item.variant_name : ""} x
              {item.quantity}
            </span>
            <span>Rp{item.subtotal.toLocaleString("id-ID")}</span>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 flex justify-between font-bold">
        <span>Total</span>
        <span>Rp{order.total_amount.toLocaleString("id-ID")}</span>
      </div>

      <button
        onClick={downloadPdf}
        className="mt-5 w-full rounded-xl bg-brand-ink py-3 font-semibold text-white print:hidden"
      >
        {order.payment_status === "paid" ? "Cetak Struk" : "Cetak Ringkasan"}
      </button>

      {showHome && (
        <Link
          href="/"
          className="mt-3 block w-full rounded-xl border py-3 text-center font-semibold"
        >
          Kembali ke Home
        </Link>
      )}
    </div>
  );
}
