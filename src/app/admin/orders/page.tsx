export const dynamic = "force-dynamic";

import OrderPage from "@/components/order/OrderPage";
import { getOrders } from "@/services/order.service";

export default async function Page() {
  const orders = await getOrders();

  return <OrderPage orders={orders} />;
}
