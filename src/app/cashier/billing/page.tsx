import { getProducts } from "@/services/product.service";
import BillingClient from "./BillingClient";

export default async function Page(){
  const products = await getProducts();
  return <BillingClient products={products}/>;
}
