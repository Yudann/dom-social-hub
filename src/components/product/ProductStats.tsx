import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function ProductStats() {
  const items = [
    ["Total Products", "128"],
    ["Available", "120"],
    ["Low Stock", "6"],
    ["Out of Stock", "2"],
  ];
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {items.map((i) => (
        <Card key={i[0]}>
          <CardHeader>
            <CardTitle className="text-sm">{i[0]}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{i[1]}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
