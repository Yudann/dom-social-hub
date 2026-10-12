export const dynamic = "force-dynamic";

import { getOrders } from "@/services/order.service";
import { Order } from "@/types/order";

export default async function ReportsPage() {
  const orders = (await getOrders()) as Order[];

  return (
    <main className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Laporan transaksi berdasarkan periode tanggal
        </p>
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-sm">Tanggal Mulai</label>
            <input
              type="date"
              className="mt-2 h-11 w-full rounded-xl border px-3"
            />
          </div>
          <div>
            <label className="text-sm">Tanggal Akhir</label>
            <input
              type="date"
              className="mt-2 h-11 w-full rounded-xl border px-3"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border bg-white p-5">
        <h2 className="font-semibold">Daftar Transaksi</h2>

        <div className="mt-4 space-y-3">
          {orders?.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border p-4 flex justify-between"
            >
              <div>
                <p className="font-semibold">{order.order_number}</p>
                <p className="text-sm text-muted-foreground">{order.status}</p>
              </div>

              <p className="font-semibold">
                Rp{order.total_amount?.toLocaleString("id-ID")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
