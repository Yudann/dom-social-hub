import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ReceiptText, User, MapPinned } from "lucide-react";
import { Order } from "@/types/order";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentSummaryCard({ order }: { order: Order }) {
  return (
    <Card className="rounded-3xl border shadow-sm">
      <CardHeader>
        <CardTitle className="text-base">Ringkasan Pesanan</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-muted/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-muted-foreground">
              <ReceiptText className="h-4 w-4" />
              <span className="text-xs">Nomor Order</span>
            </div>
            <p className="font-medium">{order.order_number}</p>
          </div>

          <div className="rounded-2xl bg-muted/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4" />
              <span className="text-xs">Nama</span>
            </div>
            <p className="font-medium">{order.customer_name || "-"}</p>
          </div>

          <div className="rounded-2xl bg-muted/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-muted-foreground">
              <MapPinned className="h-4 w-4" />
              <span className="text-xs">Nomor Meja</span>
            </div>
            <p className="font-medium">{order.table_number || "-"}</p>
          </div>
        </div>

        <div className="rounded-2xl border bg-background p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Total Pembayaran</span>
            <span className="text-xl font-semibold text-foreground">
              {formatCurrency(order.total_amount ?? 0)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
