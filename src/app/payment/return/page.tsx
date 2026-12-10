import { redirect } from "next/navigation";
import { getOrderById } from "@/lib/order-server";
import { notFound } from "next/navigation";

export default async function MidtransReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string; result?: string }>;
}) {
  const { order_id: orderId, result } = await searchParams;
  if (!orderId || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(orderId))
    redirect("/orders");

  const order = await getOrderById(orderId).catch(() => null);
  if (!order) notFound();
  // Return parameters never mark a payment paid; only the verified webhook does.
  if (order.source === "cashier") redirect("/cashier/orders");
  const state =
    order.payment_status === "paid"
      ? "success"
      : order.payment_status === "failed" || result === "cancelled"
        ? "cancelled"
        : "verifying";
  redirect(`/orders/${orderId}?payment=${state}`);
}
