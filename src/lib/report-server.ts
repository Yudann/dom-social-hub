import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { reportPeriod, reportScope, reportPage, validateReportFilters } from "@/lib/reporting";
import type { Order } from "@/types/order";

export type SalesReport = {
  totalOrders: number;
  paidOrders: number;
  revenue: number;
  unpaidOrders: number;
  operationalOrders: number;
  methods: Record<string, number>;
  bestSellers: [string, { quantity: number; revenue: number }][];
  orders: (Pick<Order, "id" | "order_number" | "created_at" | "status" | "payment_status" | "total_amount" | "pager_number"> & { is_test: boolean; requires_review: boolean })[];
  page: number;
  pageSize: number;
};

export async function getSalesReport(options: {
  from?: string; to?: string; scope?: string; source?: string; method?: string; page?: string;
} = {}) {
  const user = await getCurrentUser();
  if (!user || !["admin", "cashier"].includes(user.role)) throw new Error("Akses laporan ditolak.");
  const period = reportPeriod(options.from, options.to);
  const scope = reportScope(options.scope);
  const page = reportPage(options.page);
  validateReportFilters(options.source, options.method);
  const { data, error } = await getSupabaseAdmin().rpc("dom_sales_report", {
    p_actor: user.id,
    p_from: period.from + "T00:00:00+07:00",
    p_until: period.until + "T00:00:00+07:00",
    p_scope: scope,
    p_source: options.source || null,
    p_method: options.method || null,
    p_page: page,
  });
  if (error || !data) throw new Error("Laporan belum dapat dimuat.");
  return { stats: data as SalesReport, period, scope };
}
