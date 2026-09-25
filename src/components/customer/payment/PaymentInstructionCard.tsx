import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  Banknote,
  CreditCard,
  Copy,
  Landmark,
  QrCode,
  ScanLine,
  Store,
} from "lucide-react";
import { Button } from "@/components/ui/button";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentInstructionCard({ order }: { order: any }) {
  const method = order.payment_method;

  if (method === "bca_va") {
    const vaNumber = "1234567890";

    return (
      <Card className="rounded-3xl border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-5 w-5" />
            BCA Virtual Account
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-2xl bg-muted/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Landmark className="h-4 w-4" />
              Nomor Virtual Account
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-lg font-semibold tracking-wide">{vaNumber}</p>
              <Button variant="outline" size="sm" className="rounded-xl">
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border p-4 text-sm text-muted-foreground">
            <p>
              Silakan transfer sesuai total pembayaran ke Virtual Account di
              atas.
            </p>
            <p className="mt-2 font-medium text-foreground">
              Total: {formatCurrency(order.total_amount ?? 0)}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (method === "qris") {
    return (
      <Card className="rounded-3xl border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <QrCode className="h-5 w-5" />
            Pembayaran QRIS
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl border border-dashed p-6">
            <div className="flex h-56 w-56 items-center justify-center rounded-2xl bg-muted/50">
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <ScanLine className="h-12 w-12" />
                <span className="text-sm">QRIS Dummy</span>
              </div>
            </div>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              Scan QR di atas menggunakan mobile banking atau e-wallet kamu.
            </p>
          </div>

          <div className="rounded-2xl border p-4">
            <p className="text-sm text-muted-foreground">Total Pembayaran</p>
            <p className="mt-1 text-lg font-semibold">
              {formatCurrency(order.total_amount ?? 0)}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-3xl border shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Banknote className="h-5 w-5" />
          Pembayaran Tunai
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="rounded-2xl bg-muted/50 p-4">
          <div className="flex items-start gap-3">
            <Store className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium">Bayar langsung ke kasir</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tunjukkan nomor order ini ke kasir dan lakukan pembayaran tunai.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border p-4">
          <p className="text-sm text-muted-foreground">Nomor Order</p>
          <p className="mt-1 font-semibold">{order.order_number}</p>

          <p className="mt-4 text-sm text-muted-foreground">Total Pembayaran</p>
          <p className="mt-1 text-lg font-semibold">
            {formatCurrency(order.total_amount ?? 0)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
