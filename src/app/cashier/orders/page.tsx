export const dynamic = "force-dynamic";

import { getOrders } from "@/services/order.service";
import OrderActions from "./OrderActions";

export default async function Page() {
  const orders = await getOrders();

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Pesanan Masuk</h1>
        <p className="mt-2 text-muted-foreground">
          Kelola pesanan customer dan proses transaksi.
        </p>

        <div className="mt-6 space-y-4">
          {orders?.map((order: any) => (
            <div key={order.id} className="rounded-3xl bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-bold">{order.order_number}</h2>
                  <p className="text-sm text-muted-foreground">
                    {order.customer_name || "Walk In"}
                  </p>
                  <p className="mt-1 font-semibold">
                    Rp{order.total_amount.toLocaleString("id-ID")}
                  </p>
                  <p className="text-sm">Pembayaran: {order.payment_method}</p>
                </div>

                <OrderActions
                  id={order.id}
                  status={order.status}
                  paymentStatus={order.payment_status}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
