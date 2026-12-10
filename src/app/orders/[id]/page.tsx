export const dynamic = "force-dynamic";

import { getOrderForPage } from "@/lib/order-page";
import OrderTrackingClient from "@/components/customer/OrderTrackingClient";
import { Order } from "@/types/order";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { id } = await params;
  const { payment } = await searchParams;

  const order = (await getOrderForPage(id)) as Order;
  return (
    <OrderTrackingClient
      initialOrder={order}
      returnState={
        payment === "verifying" ||
        payment === "cancelled" ||
        payment === "success"
          ? payment
          : undefined
      }
    />
  );
}
