import OrderTable from "./OrderTable";
import OrderDialog from "./OrderDialog";
import { Order } from "@/types/order";

export default function OrderPage({ orders }: { orders: Order[] }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Orders</h1>
          <p className="text-sm text-muted-foreground">
            Manage restaurant orders
          </p>
        </div>
        <OrderDialog />
      </div>

      <OrderTable orders={orders} />
    </div>
  );
}
