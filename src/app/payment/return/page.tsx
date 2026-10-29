import { redirect } from "next/navigation";

export default async function MidtransReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string; source?: string }>;
}) {
  const { order_id: orderId, source } = await searchParams;
  if (!orderId || !/^[\da-f-]{36}$/i.test(orderId)) redirect("/orders");

  // Redirect parameters only select the destination. The saved payment status
  // is changed exclusively by the signed Midtrans notification handler.
  if (source === "cashier") redirect("/cashier/orders");
  redirect(`/payment/${orderId}`);
}
