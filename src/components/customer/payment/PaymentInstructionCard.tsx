import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  Banknote,
  CreditCard,
  Landmark,
  QrCode,
  Store,
} from "lucide-react";
import Image from "next/image";
import { Order } from "@/types/order";
import { PaymentMethodSetting } from "@/services/payment-settings.service";

function formatCurrency(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

export default function PaymentInstructionCard({ order, setting }: { order: Order; setting?: PaymentMethodSetting }) {
  const method = order.payment_method;

  if (method === "bca_va" || method === "transfer") {
    return (
      <Card className="rounded-3xl border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-5 w-5" />
            {setting?.label ?? "Transfer Bank"}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-2xl bg-muted/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Landmark className="h-4 w-4" />
              {setting?.bank_name || "Rekening tujuan"}
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-lg font-semibold tracking-wide">{setting?.account_number || "Nomor rekening belum diatur"}</p>
            </div>
          </div>

          <div className="rounded-2xl border p-4 text-sm text-muted-foreground">
            <p>
              {setting?.instructions || "Silakan transfer sesuai total pembayaran ke rekening di atas."}
            </p>
            {setting?.account_name && <p className="mt-2">Atas nama <strong className="text-foreground">{setting.account_name}</strong></p>}
            <p className="mt-2 font-medium text-foreground">
              Total: {formatCurrency(order.total_amount ?? 0)}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (method === "midtrans") {
    return (
      <Card className="rounded-3xl border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-5 w-5" />
            Pembayaran online dengan Midtrans
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl bg-brand-blush p-4 text-sm leading-6 text-brand-dark">
            Pilih bank, e-wallet, QRIS, atau kartu yang tersedia pada halaman pembayaran aman Midtrans. Status pesanan akan diperbarui otomatis setelah pembayaran terverifikasi.
          </div>
          <div className="rounded-2xl border p-4">
            <p className="text-sm text-muted-foreground">Total Pembayaran</p>
            <p className="mt-1 text-lg font-semibold">{formatCurrency(order.total_amount ?? 0)}</p>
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
            {setting?.label ?? "Pembayaran QRIS"}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl border border-dashed p-6">
            <div className="flex h-56 w-56 items-center justify-center rounded-2xl bg-white p-3">
              <Image
                src="/qris-dummy.png"
                alt="QRIS Dummy Dom Social Hub"
                width={220}
                height={220}
                className="h-full w-full object-contain"
              />
            </div>

            <p className="mt-4 text-center text-sm text-muted-foreground">
              {setting?.instructions || "Scan QR di atas menggunakan mobile banking atau e-wallet kamu."}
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
              <p className="font-medium">{setting?.label ?? "Bayar langsung ke kasir"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {setting?.instructions || "Tunjukkan nomor order ini ke kasir dan lakukan pembayaran tunai."}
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
