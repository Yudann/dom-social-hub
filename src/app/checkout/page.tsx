export const dynamic = "force-dynamic";

import CheckoutPage from "@/components/customer/CheckoutPage";
import { getPaymentMethodSettings } from "@/services/payment-settings.service";
export default async function Page() {
  const settings = await getPaymentMethodSettings();
  return <CheckoutPage paymentMethods={settings.filter((setting) => setting.customer_enabled)} />;
}
