import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

import { getProductStats } from "@/services/product.service";

export default async function ProductStats() {
  const stats = await getProductStats();

  const items = [
    ["Total Products", stats.total],
    ["Available", stats.available],
    ["Low Stock", stats.lowStock],
    ["Out of Stock", stats.outOfStock],
    ["Need Restock", stats.lowStock + stats.outOfStock],
  ];

  return (
    <div className="grid gap-4 md:grid-cols-5">
      {items.map(([title, value]) => (
        <Card key={title}>
          <CardHeader>
            <CardTitle className="text-sm">{title}</CardTitle>
          </CardHeader>

          <CardContent>
            <p className="text-2xl font-semibold">{value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
