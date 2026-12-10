import ReportContent from "@/components/dashboard/ReportContent";
import type { SalesReport } from "@/lib/report-server";

export default async function ReportFixture({ searchParams }: { searchParams: Promise<{ scope?: string; page?: string }> }) {
  const params = await searchParams;
  const scope = params.scope === "test" ? "test" : "operational";
  const page = params.page === "2" ? 2 : 1;
  const stats: SalesReport = {
    totalOrders: 10006, paidOrders: 10005, revenue: scope === "test" ? 20000 : 100050,
    unpaidOrders: 1, operationalOrders: 0, methods: { cash: 100050 },
    bestSellers: [["Menu QA sintetis", { quantity: 10005, revenue: 100050 }]],
    page, pageSize: 50,
    orders: [{ id: "40000000-0000-4000-8000-000000000001", order_number: "QA-REPORT-" + page,
      created_at: "2030-01-01T17:00:00Z", status: "completed", payment_status: "paid",
      total_amount: 10, pager_number: null, is_test: scope === "test", requires_review: false }],
  };
  return <ReportContent title="Laporan QA sintetis" stats={stats} period={{ from: "2030-01-02", to: "2030-01-02", until: "2030-01-03" }} scope={scope} page={page} />;
}
