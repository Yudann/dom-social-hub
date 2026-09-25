import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import { Package, ShoppingCart, Clock, Wallet } from "lucide-react";

import { getDashboardStats } from "@/services/dashboard.service";

export default async function DashboardStats() {
  const stats = await getDashboardStats();

  const items = [
    {
      title: "Total Products",
      value: stats.totalProducts,
      icon: Package,
    },

    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: ShoppingCart,
    },

    {
      title: "Pending Orders",
      value: stats.pendingOrders,
      icon: Clock,
    },

    {
      title: "Revenue",
      value: `Rp${stats.revenue.toLocaleString("id-ID")}`,
      icon: Wallet,
    },
  ];

  return (
    <div
      className="
      grid
      gap-4
      md:grid-cols-4
    "
    >
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <Card key={item.title}>
            <CardHeader
              className="
                flex
                flex-row
                items-center
                justify-between
                "
            >
              <CardTitle className="text-sm">{item.title}</CardTitle>

              <Icon className="size-5 text-muted-foreground" />
            </CardHeader>

            <CardContent>
              <p
                className="
                  text-2xl
                  font-semibold
                "
              >
                {item.value}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
