export const dynamic = "force-dynamic";
import OrderPage from "@/components/order/OrderPage";
import OrderListFilters from "@/components/order/OrderListFilters";
import ListPagination from "@/components/admin/ListPagination";
import { getOrdersPage } from "@/lib/order-server";
import { listPage } from "@/lib/list-navigation";
import type { Order } from "@/types/order";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    q?: string;
    status?: string;
    payment?: string;
  }>;
}) {
  const params = await searchParams;
  const page = listPage(params.page);
  const { orders, total } = await getOrdersPage(
    { search: params.q, status: params.status, paymentStatus: params.payment },
    page,
  );
  return (
    <main className="space-y-5">
      <form method="get" className="space-y-3 rounded-2xl border bg-white p-4">
        <OrderListFilters params={params} />
        <button className="min-h-11 rounded-xl bg-brand-ink px-4 text-white">
          Terapkan filter
        </button>
      </form>
      <OrderPage orders={orders as Order[]} />
      {!orders.length && <p>Tidak ada pesanan yang cocok.</p>}
      <ListPagination
        path="/admin/orders"
        params={params}
        page={page}
        total={total}
      />
    </main>
  );
}
