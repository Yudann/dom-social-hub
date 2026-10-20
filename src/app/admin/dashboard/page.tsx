export const dynamic = "force-dynamic";

import TransactionCalendarDialog from "@/components/dashboard/TransactionCalendarDialog";
import { getDashboardStats } from "@/services/dashboard.service";
import { getOrders } from "@/services/order.service";
import { Order } from "@/types/order";

function formatRupiah(amount: number) {
  return `Rp${amount.toLocaleString("id-ID")}`;
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

function toDateKey(date: string | Date) {
  const d = typeof date === "string" ? new Date(date) : date;

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",

  processing: "bg-blue-100 text-blue-700",

  completed: "bg-neutral-100 text-neutral-800",

  cancelled: "bg-red-100 text-red-700",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`
        inline-flex
        items-center
        rounded-full
        px-2.5
        py-1
        text-xs
        font-medium
        capitalize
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

  const [stats, rawOrders] = await Promise.all([getDashboardStats(), getOrders()]);
  const orders = rawOrders as Order[];

  const transactionDates = Array.from(
    new Set(orders.map((o) => toDateKey(o.created_at))),
  );

  const filteredOrders = (() => {
    if (!from) return orders;

    const start = from;
    const end = to ?? from;

    return orders.filter((o) => {
      const key = toDateKey(o.created_at);

      return key >= start && key <= end;
    });
  })();

  const filteredRevenue = filteredOrders.reduce(
    (sum: number, o: Order) =>
      sum +
      (o.status === "completed" || o.payment_status === "paid"
        ? Number(o.total_amount ?? 0)
        : 0),

    0,
  );

  const isFiltering = Boolean(from);

  const displayedOrders = isFiltering ? filteredOrders : orders.slice(0, 8);

  /*
    CHART 7 HARI
  */

  const days = Array.from({
    length: 7,
  }).map((_, i) => {
    const d = new Date();

    d.setHours(12, 0, 0, 0);

    d.setDate(d.getDate() - (6 - i));

    return d;
  });

  const salesByDay = days.map((day) => {
    const key = toDateKey(day);

    const total = orders
      .filter((order) => toDateKey(order.created_at) === key)
      .reduce(
        (sum: number, order: Order) => sum + Number(order.total_amount ?? 0),

        0,
      );

    return {
      label: new Intl.DateTimeFormat("id-ID", {
        weekday: "short",
        timeZone: "Asia/Jakarta",
      }).format(day),

      total,
    };
  });

  const maxSale = Math.max(...salesByDay.map((d) => d.total), 1);

  return (
    <main
      className="
        space-y-6
        p-4
        sm:p-6
      "
    >
      <div>
        <h1
          className="
            text-2xl
            font-bold
            sm:text-3xl
          "
        >
          Dashboard
        </h1>

        <p
          className="
            text-sm
            text-muted-foreground
          "
        >
          Ringkasan transaksi dan aktivitas restoran
        </p>
      </div>

      <div
        className="
          grid
          grid-cols-2
          gap-3
          lg:grid-cols-4
        "
      >
        <StatCard title="Total Produk" value={stats.totalProducts} />

        <StatCard title="Total Order" value={stats.totalOrders} />

        <StatCard title="Order Pending" value={stats.pendingOrders} />

        <StatCard title="Revenue" value={formatRupiah(stats.revenue)} />
      </div>

      <div
        className="
          grid
          gap-4
          lg:grid-cols-2
        "
      >
        <div
          className="
            rounded-2xl
            bg-white
            p-5
            shadow-sm
          "
        >
          <h2
            className="
              mb-6
              font-semibold
            "
          >
            Penjualan 7 Hari Terakhir
          </h2>

          <div
            className="
              flex
              h-64
              items-end
              gap-3
            "
          >
            {salesByDay.map((day, i) => (
              <div
                key={i}
                className="
                      group
                      flex-1
                      flex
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
    relative
    flex
    h-52
    w-full
    items-end
    rounded-xl
    bg-neutral-100
    overflow-hidden
  "
                >
                  <div
                    className="
      absolute
      bottom-0
      w-full
      rounded-xl
      bg-gradient-to-t
      from-black
      to-neutral-500
      transition-all
      duration-700
    "
                    style={{
                      height: `${
                        day.total === 0
                          ? 5
                          : Math.max((day.total / maxSale) * 100, 10)
                      }%`,
                    }}
                  />
                </div>

                <span
                  className="
                        text-xs
                      "
                >
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          className="
            flex
            items-start
            justify-end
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
          <p
            className="
                text-sm
                opacity-70
              "
          >
            Revenue Periode Ini
          </p>

          <p
            className="
                text-2xl
                font-bold
              "
          >
            {formatRupiah(filteredRevenue)}
          </p>

          <p
            className="
                text-sm
                opacity-70
              "
          >
            {filteredOrders.length} transaksi ditemukan
          </p>
        </div>
      )}

      <div
        className="
          rounded-2xl
          bg-white
          p-5
          shadow-sm
        "
      >
        <h2
          className="
            mb-4
            font-semibold
          "
        >
          {isFiltering ? "Transaksi Sesuai Filter" : "Order Terbaru"}
        </h2>

        <div
          className="
            overflow-x-auto
          "
        >
          <table
            className="
              w-full
              text-sm
            "
          >
            <tbody>
              {displayedOrders.map((order) => (
                <tr
                  key={order.id}
                  className="
                        border-b
                      "
                >
                  <td
                    className="
                          py-3
                        "
                  >
                    {order.order_number}

                    <p
                      className="
                            text-xs
                            text-muted-foreground
                          "
                    >
                      {formatDate(order.created_at)}
                    </p>
                  </td>

                  <td>{order.customer_name ?? "-"}</td>

                  <td>
                    <StatusBadge status={order.status} />
                  </td>

                  <td
                    className="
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

function StatCard({ title, value }: { title: string; value: string | number }) {
  return (
    <div
      className="
        rounded-2xl
        bg-white
        p-4
        shadow-sm
      "
    >
      <p
        className="
          text-xs
          text-muted-foreground
        "
      >
        {title}
      </p>

      <p
        className="
          mt-1
          text-2xl
          font-bold
        "
      >
        {value}
      </p>
    </div>
  );
}
