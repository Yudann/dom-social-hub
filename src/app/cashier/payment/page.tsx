export const dynamic = "force-dynamic";

import { getOrderById } from "@/lib/order-server";
import { getPaymentMethodSettings } from "@/services/payment-settings.service";
import PaymentClient from "./PaymentClient";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;
  const order = params.order ? await getOrderById(params.order) : null;
  const paymentMethods = await getPaymentMethodSettings();

  return (
    <PaymentClient
      order={order}
      paymentMethods={paymentMethods.filter((setting) => setting.enabled)}
    />
  );
}
