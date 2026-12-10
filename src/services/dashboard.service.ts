import "server-only";
import { getSalesReport } from "@/lib/report-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export async function getDashboardStats() {
  const { stats } = await getSalesReport();
  const { count, error } = await getSupabaseAdmin()
    .from("products")
    .select("id", { head: true, count: "exact" })
    .neq("status", "inactive");
  if (error) throw new Error("Statistik produk belum tersedia.");
  return {
    totalProducts: count ?? 0,
    totalOrders: stats.totalOrders,
    pendingOrders: stats.unpaidOrders,
    revenue: stats.revenue,
  };
}
