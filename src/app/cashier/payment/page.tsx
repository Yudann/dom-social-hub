export const dynamic = "force-dynamic";

import { getOrderById } from "@/services/order.service";
import PaymentClient from "./PaymentClient";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const params = await searchParams;
  const order = params.order ? await getOrderById(params.order) : null;

  return <PaymentClient order={order} />;
}
