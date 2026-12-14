export const dynamic = "force-dynamic";

import { getOrdersPage } from "@/lib/order-server";
import {
  reportPeriod,
  reportScope,
  validateReportFilters,
} from "@/lib/reporting";
import { getSalesReport } from "@/lib/report-server";
import { Order } from "@/types/order";
import { listPage } from "@/lib/list-navigation";
import ListPagination from "@/components/admin/ListPagination";
import OrderListFilters from "@/components/order/OrderListFilters";
import OrdersList from "./OrdersList";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    payment?: string;
    from?: string;
    to?: string;
    source?: string;
    method?: string;
    scope?: string;
  }>;
}) {
  const params = await searchParams;
  let period;
  let scope;
  try {
    period = reportPeriod(params.from, params.to);
    scope = reportScope(params.scope);
    validateReportFilters(params.source, params.method);
  } catch {
    return (
      <main className="p-6">
        <p role="alert">
          Tanggal atau filter pesanan tidak valid.{" "}
          <a href="/cashier/orders" className="underline">
            Kembali ke hari ini
          </a>
        </p>
      </main>
    );
  }
  const page = listPage(params.page);
  let listTotal = 0;
  let orders: Order[];
  let stats: Awaited<ReturnType<typeof getSalesReport>>["stats"];
  try {
    const listing = await getOrdersPage(
      {
        search: params.q,
        status: params.status,
        paymentStatus: params.payment,
        from: period.from,
        to: period.until,
        source: params.source,
        paymentMethod: params.method,
        scope,
      },
      page,
    );
    orders = listing.orders as Order[];
    listTotal = listing.total;
    ({ stats } = await getSalesReport({
      from: period.from,
      to: period.to,
      scope,
      source: params.source,
      method: params.method,
    }));
  } catch {
    return (
      <main className="p-6">
        <h1 className="text-2xl font-bold">Pesanan Masuk</h1>
        <p role="alert" className="mt-4">
          Daftar belum dapat dimuat. Periksa koneksi dan akses staf, lalu muat
          ulang halaman.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-50 p-5">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Pesanan Masuk</h1>
        <p className="mt-2 text-muted-foreground">
          Kelola pesanan customer dan proses transaksi.
        </p>

        <form
          method="get"
          className="mt-4 space-y-3 rounded-2xl border bg-white p-4"
        >
          {Object.entries(params)
            .filter(
              ([key, value]) =>
                value && !["page", "q", "status", "payment"].includes(key),
            )
            .map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
          <OrderListFilters params={params} />
          <button className="min-h-11 rounded-xl bg-brand-ink px-4 text-white">
            Cari seluruh periode
          </button>
        </form>
        <OrdersList
          orders={orders || []}
          dateFrom={period.from}
          dateTo={period.to}
          source={params.source || ""}
          method={params.method || ""}
          scope={scope}
          totalRevenue={stats.revenue}
          paidCount={stats.paidOrders}
          totalCount={stats.totalOrders}
        />
        <ListPagination
          path="/cashier/orders"
          params={params}
          page={page}
          total={listTotal}
        />
      </div>
    </main>
  );
}
