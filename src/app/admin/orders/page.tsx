export const dynamic = "force-dynamic";

import OrderPage from "@/components/order/OrderPage";
import { getOrders } from "@/lib/order-server";

export default async function Page() {
  const orders = await getOrders();

  return <OrderPage orders={orders} />;
}
