import OrderTable from "./OrderTable";
import Link from "next/link";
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
        <Link
          href="/cashier/billing"
          className="rounded-xl bg-brand-red px-4 py-3 text-sm font-semibold text-white"
        >
          Buat pesanan melalui POS
        </Link>
      </div>

      <OrderTable orders={orders} />
    </div>
  );
}
