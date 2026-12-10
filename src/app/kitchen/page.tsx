export const dynamic = "force-dynamic";

import OperationsBoard from "@/components/operations/OperationsBoard";
import { getOrders } from "@/lib/order-server";
import { Order } from "@/types/order";

export default async function KitchenPage() {
  const orders = (await getOrders({ activePaid: true })) as Order[];
  return <OperationsBoard station="kitchen" initialOrders={orders} />;
}
