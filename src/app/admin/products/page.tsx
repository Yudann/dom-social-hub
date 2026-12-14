export const dynamic = "force-dynamic";

import ProductPage from "@/components/product/ProductPage";

import { getAdminProducts } from "@/lib/catalog-server";

export default async function Page() {
  const products = await getAdminProducts();

  return <ProductPage products={products} />;
}
