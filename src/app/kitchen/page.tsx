export const dynamic = "force-dynamic";

import OperationsBoard from "@/components/operations/OperationsBoard";
import { getOrders } from "@/services/order.service";
import { Order } from "@/types/order";

export default async function KitchenPage() {
  const orders = (await getOrders()) as Order[];
  return <OperationsBoard station="kitchen" initialOrders={orders} />;
}
