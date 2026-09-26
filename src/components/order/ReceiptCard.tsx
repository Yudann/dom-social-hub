"use client";

import { Order, OrderItem } from "@/types/order";

export default function ReceiptCard({ order }: { order: Order }) {
  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm">
      <div className="text-center border-b pb-4">
        <h2 className="text-xl font-bold">Dapur Ina Aina</h2>
        <p className="text-sm text-muted-foreground">Receipt Pesanan</p>
      </div>

      <div className="mt-4 space-y-1 text-sm">
        <p>
          Order: <b>{order.order_number}</b>
        </p>
        <p>
          Customer: <b>{order.customer_name || "Walk In"}</b>
        </p>
        <p>
          Status: <b className="capitalize">{order.status}</b>
        </p>
        <p>
          Pembayaran: <b>{order.payment_method || "-"}</b>
        </p>
      </div>

      <div className="my-5 border-t pt-4 space-y-3">
        {order.items?.map((item: OrderItem) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span>
              {item.product?.name} x{item.quantity}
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
        onClick={() => window.print()}
        className="mt-5 w-full rounded-xl bg-[#10D777] py-3 font-semibold text-white"
      >
        Download / Print Struk
      </button>
    </div>
  );
}
