import TransactionCalendarDialog from "@/components/dashboard/TransactionCalendarDialog";
import { getDashboardStats } from "@/services/dashboard.service";
import { getOrders } from "@/services/order.service";

function formatRupiah(amount: number) {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toDateKey(date: string | Date) {
  const d = typeof date === "string" ? new Date(date) : date;

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${y}-${m}-${day}`;
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  processing: "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`
        inline-flex items-center rounded-full px-2.5 py-1
        text-xs font-medium capitalize
        ${STATUS_STYLES[status] ?? "bg-neutral-100 text-neutral-700"}
      `}
    >
      {status}
    </span>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    from?: string;
    to?: string;
  }>;
}) {
  const { from, to } = await searchParams;

  const [stats, orders] = await Promise.all([getDashboardStats(), getOrders()]);

  const transactionDates = Array.from(
    new Set(orders.map((o: any) => toDateKey(o.created_at))),
  );

  const filteredOrders = (() => {
    if (!from) {
      return orders;
    }

    const start = from;
    const end = to ?? from;

    return orders.filter((o: any) => {
      const key = toDateKey(o.created_at);

      return key >= start && key <= end;
    });
  })();

  // revenue berdasarkan transaksi selesai
  const filteredRevenue = filteredOrders.reduce(
    (sum: number, o: any) =>
      sum +
      (o.status === "completed" || o.payment_status === "paid"
        ? (o.total_amount ?? 0)
        : 0),
    0,
  );

  const isFiltering = Boolean(from);

  const displayedOrders = isFiltering ? filteredOrders : orders.slice(0, 8);

  /*
    Chart 7 hari terakhir
  */

  const days = Array.from({
    length: 7,
  }).map((_, i) => {
    const d = new Date();

    d.setHours(0, 0, 0, 0);

    d.setDate(d.getDate() - (6 - i));

    return d;
  });

  const salesByDay = days.map((day) => {
    const dayStr = toDateKey(day);

    const total = orders
      .filter((o: any) => toDateKey(o.created_at) === dayStr)
      .reduce(
        (sum: number, o: any) =>
          sum +
          (o.status === "completed" || o.payment_status === "paid"
            ? (o.total_amount ?? 0)
            : 0),
        0,
      );

    return {
      label: day.toLocaleDateString("id-ID", {
        weekday: "short",
      }),

      total,
    };
  });

  const maxSale = Math.max(...salesByDay.map((d) => d.total), 1);

  return (
    <main className="space-y-6 p-4 sm:p-6">
      {/* Header */}

      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Dashboard</h1>

        <p className="text-sm text-muted-foreground">
          Ringkasan transaksi dan aktivitas restoran
        </p>
      </div>

      {/* Stats */}

      <div
        className="
        grid grid-cols-2 gap-3
        sm:gap-4
        lg:grid-cols-4
        "
      >
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Total Produk</p>

          <p className="mt-1 text-2xl font-bold">{stats.totalProducts}</p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Total Order</p>

          <p className="mt-1 text-2xl font-bold">{stats.totalOrders}</p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Order Pending</p>

          <p className="mt-1 text-2xl font-bold text-amber-600">
            {stats.pendingOrders}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Revenue</p>

          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {formatRupiah(stats.revenue)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Chart */}

        <div
          className="
          rounded-2xl bg-white
          p-5 shadow-sm
        "
        >
          <h2 className="mb-5 font-semibold">Penjualan 7 Hari Terakhir</h2>

          <div
            className="
            flex
            h-56
            items-end
            gap-3
          "
          >
            {salesByDay.map((day, i) => (
              <div
                key={i}
                className="
                    flex
                    flex-1
                    flex-col
                    items-center
                    gap-2
                    "
              >
                <span
                  className="
                      text-[10px]
                      text-muted-foreground
                    "
                >
                  {formatRupiah(day.total)}
                </span>

                <div
                  className="
                      flex
                      h-full
                      w-full
                      items-end
                    "
                >
                  <div
                    className="
                        w-full
                        rounded-t-lg
                        bg-black
                        "
                    style={{
                      height: `${Math.max((day.total / maxSale) * 100, 5)}%`,
                    }}
                  />
                </div>

                <span className="text-xs">{day.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar */}

        <div
          className="
          flex
          justify-end
          items-start
        "
        >
          <TransactionCalendarDialog
            transactionDates={transactionDates}
            initialFrom={from}
            initialTo={to}
          />
        </div>
      </div>

      {isFiltering && (
        <div
          className="
          rounded-3xl
          bg-black
          p-5
          text-white
          "
        >
          <p className="text-sm opacity-70">Revenue Periode Ini</p>

          <p className="text-2xl font-bold">{formatRupiah(filteredRevenue)}</p>

          <p className="mt-1 text-sm opacity-70">
            {filteredOrders.length} transaksi ditemukan
          </p>
        </div>
      )}

      {/* Orders */}

      <div
        className="
      rounded-2xl
      bg-white
      p-5
      shadow-sm
      "
      >
        <h2 className="mb-4 font-semibold">
          {isFiltering ? "Transaksi Sesuai Filter" : "Order Terbaru"}
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="pb-3 text-left">Order</th>

                <th className="pb-3 text-left">Customer</th>

                <th className="pb-3 text-left">Status</th>

                <th className="pb-3 text-right">Total</th>
              </tr>
            </thead>

            <tbody>
              {displayedOrders.map((order: any) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="py-3">
                    <p className="font-medium">{order.order_number}</p>

                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.created_at)}
                    </p>
                  </td>

                  <td>{order.customer_name ?? "-"}</td>

                  <td>
                    <StatusBadge status={order.status} />
                  </td>

                  <td
                    className="
                      py-3
                      text-right
                      font-semibold
                      "
                  >
                    {formatRupiah(order.total_amount ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
