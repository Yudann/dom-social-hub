import StatsCard from "@/components/dashboard/StatsCard";
import SalesChart from "@/components/dashboard/SalesChart";
import RecentOrderTable from "@/components/dashboard/RecentOrderTable";
export default function Page() {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-4 gap-4">
        {[
          ["Products", "120"],
          ["Orders", "86"],
          ["Revenue", "Rp12M"],
          ["Low Stock", "8"],
        ].map((x) => (
          <StatsCard key={x[0]} title={x[0]} value={x[1]} />
        ))}
      </div>
      <SalesChart />
      <RecentOrderTable />
    </div>
  );
}
