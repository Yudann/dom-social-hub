export const dynamic = "force-dynamic";

import { getOrders } from "@/services/order.service";
import { Order } from "@/types/order";
import OrdersList from "./OrdersList";

export default async function Page() {
  const orders = (await getOrders()) as Order[];

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Pesanan Masuk</h1>
        <p className="mt-2 text-muted-foreground">
          Kelola pesanan customer dan proses transaksi.
        </p>

        <OrdersList orders={orders || []} />
      </div>
    </main>
  );
}
