export const dynamic = "force-dynamic";

import { getOrderById } from "@/services/order.service";
import OrderTrackingClient from "@/components/customer/OrderTrackingClient";
import { Order } from "@/types/order";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = (await getOrderById(id)) as Order;
  return <OrderTrackingClient initialOrder={order} />;
}
