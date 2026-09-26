export const dynamic = "force-dynamic";

import { getProducts } from "@/services/product.service";
import Menu from "@/components/customer/Menu";

export default async function Home() {
  const products = await getProducts();

  return <Menu products={products} />;
}
