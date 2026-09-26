export const dynamic = "force-dynamic";

import { getProductsGrouped } from "@/services/product.service";
import BillingClient from "./BillingClient";

export default async function Page() {
  const products = await getProductsGrouped();
  return <BillingClient products={products} />;
}
