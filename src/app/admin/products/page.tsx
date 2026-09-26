export const dynamic = "force-dynamic";

import ProductPage from "@/components/product/ProductPage";

import { getProducts } from "@/services/product.service";

export default async function Page() {
  const products = await getProducts();

  return <ProductPage products={products} />;
}
