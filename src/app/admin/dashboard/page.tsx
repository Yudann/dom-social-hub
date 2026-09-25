import DashboardStats from "@/components/dashboard/DashboardStats";
import ProductStats from "@/components/product/ProductStats";

export default function DashboardPage() {
  return (
    <main
      className="
      space-y-6
      p-6
    "
    >
      <div>
        <h1
          className="
          text-3xl
          font-bold
        "
        >
          Dashboard
        </h1>

        <p
          className="
          text-muted-foreground
        "
        >
          Ringkasan aktivitas restoran hari ini
        </p>
      </div>

      <DashboardStats />
    </main>
  );
}
