export const dynamic = "force-dynamic";

import { getOrderForPage } from "@/lib/order-page";
import { notFound, redirect } from "next/navigation";
import PaymentHeader from "@/components/customer/payment/PaymentHeader";
import PaymentSummaryCard from "@/components/customer/payment/PaymentSummaryCard";
import PaymentInstructionCard from "@/components/customer/payment/PaymentInstructionCard";
import PaymentItemsCard from "@/components/customer/payment/PaymentItemsCard";
import PaymentFooterBar from "@/components/customer/payment/PaymentFooterBar";
import { getPaymentMethodSettings } from "@/services/payment-settings.service";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { id } = await params;
  const { checkout } = await searchParams;

  if (!id) {
    notFound();
  }

  const order = await getOrderForPage(id);
  if (!order) {
    notFound();
  }
  if (order.payment_status === "paid")
    redirect(`/orders/${id}?payment=success`);

  const paymentMethods = await getPaymentMethodSettings();
  const setting = paymentMethods.find(
    (option) =>
      option.code === order.payment_method ||
      (order.payment_method === "bca_va" && option.code === "transfer"),
  );

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pb-28 pt-4 sm:px-6 lg:px-8">
        <PaymentHeader
          paymentMethod={order.payment_method}
          methodLabel={setting?.label}
        />
        {checkout === "retry" && order.payment_method === "midtrans" && (
          <p
            role="alert"
            className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm leading-6 text-amber-950"
          >
            Pesanan sudah dibuat, tetapi halaman pembayaran belum berhasil
            dibuka. Tekan “Lanjut ke pembayaran” untuk mencoba lagi. Jangan
            membuat pesanan baru.
          </p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <PaymentSummaryCard order={order} />
            <PaymentItemsCard order={order} />
          </div>

          <div className="space-y-6">
            <PaymentInstructionCard order={order} setting={setting} />
          </div>
        </div>
      </div>

      <PaymentFooterBar order={order} />
    </main>
  );
}
