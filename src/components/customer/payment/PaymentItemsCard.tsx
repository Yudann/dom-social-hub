import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Separator } from "@/components/ui/separator";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentItemsCard({ order }: { order: any }) {
  const items = order.order_items || [];

  return (
    <Card className="rounded-3xl border shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">Detail Pesanan</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada item pesanan.
          </p>
        ) : (
          <>
            {items.map((item: any, index: number) => (
              <div key={item.id || index}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium">
                      {item.product?.name || "Produk"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {item.quantity} x {formatCurrency(item.price)}
                    </p>
                  </div>

                  <p className="text-sm font-medium">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>

                {index !== items.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
}
