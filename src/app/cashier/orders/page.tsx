export const dynamic = "force-dynamic";

import { getOrders } from "@/lib/order-server";
import { reportPeriod, summarizeOrders } from "@/lib/reporting";
import { Order } from "@/types/order";
import OrdersList from "./OrdersList";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
    source?: string;
    method?: string;
  }>;
}) {
  const params = await searchParams;
  let period;
  try {
    period = reportPeriod(params.from, params.to);
  } catch {
    return (
      <main className="p-6">
        <p role="alert">Rentang tanggal tidak valid.</p>
      </main>
    );
  }
  const orders = (await getOrders({
    from: period.from,
    to: period.until,
    source: params.source,
    paymentMethod: params.method,
  })) as Order[];
  const paidOrders = orders.filter((order) => order.payment_status === "paid");
  const totalRevenue = summarizeOrders(orders).revenue;

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Pesanan Masuk</h1>
        <p className="mt-2 text-muted-foreground">
          Kelola pesanan customer dan proses transaksi.
        </p>

        <OrdersList
          orders={orders || []}
          dateFrom={period.from}
          dateTo={period.to}
          source={params.source || ""}
          method={params.method || ""}
          totalRevenue={totalRevenue}
          paidCount={paidOrders.length}
        />
      </div>
    </main>
  );
}
