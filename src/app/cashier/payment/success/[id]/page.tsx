export const dynamic = "force-dynamic";

import { getOrderById } from "@/lib/order-server";
import { redirect } from "next/navigation";
import Link from "next/link";
import ReceiptCard from "@/components/order/ReceiptCard";
import { OrderItem } from "@/types/order";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (order.payment_status !== "paid") redirect("/cashier/payment?order=" + id);

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Pembayaran Berhasil 🎉</h1>

        <div className="mt-5 space-y-3">
          <p>
            Nomor Order: <b>{order.order_number}</b>
          </p>
          <p>
            Status: <b>{order.status}</b>
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {order.order_items?.map((item: OrderItem) => (
            <div
              key={item.id}
              className="flex justify-between rounded-xl bg-neutral-50 p-3"
            >
              <span>
                {item.product_name || item.product?.name}
                {item.variant_name ? " · " + item.variant_name : ""} x{" "}
                {item.quantity}
              </span>
              <span>Rp{item.subtotal.toLocaleString("id-ID")}</span>
            </div>
          ))}
        </div>

        <p className="mt-5 text-xl font-bold">
          Total Rp{order.total_amount.toLocaleString("id-ID")}
        </p>

        <ReceiptCard order={order} />

        <Link
          href="/cashier/billing"
          className="mt-6 block rounded-2xl bg-black p-3 text-center text-white"
        >
          Pesanan Baru
        </Link>
      </div>
    </main>
  );
}
