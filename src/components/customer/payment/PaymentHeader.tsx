import Link from "next/link";
import { ArrowLeft, Banknote, CreditCard, QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";

function getPaymentMeta(method?: string) {
  switch (method) {
    case "bca_va":
    case "transfer":
      return {
        label: "Transfer Bank",
        icon: CreditCard,
      };
    case "qris":
      return {
        label: "QRIS",
        icon: QrCode,
      };
    case "midtrans":
      return {
        label: "Bayar sekarang",
        icon: CreditCard,
      };
    default:
      return {
        label: "Bayar di kasir",
        icon: Banknote,
      };
  }
}

export default function PaymentHeader({
  paymentMethod,
  methodLabel,
}: {
  paymentMethod?: string;
  methodLabel?: string;
}) {
  const meta = getPaymentMeta(paymentMethod);
  const Icon = meta.icon;

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-3">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Pembayaran
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Selesaikan pembayaran untuk melanjutkan pesanan kamu.
          </p>
        </div>
      </div>

      <Badge className="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs">
        <Icon className="h-3.5 w-3.5" />
        {paymentMethod === "cash" || paymentMethod === "midtrans"
          ? meta.label
          : (methodLabel ?? meta.label)}
      </Badge>
    </div>
  );
}
