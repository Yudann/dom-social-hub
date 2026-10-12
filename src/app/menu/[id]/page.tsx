export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getProductById } from "@/services/product.service";
import ProductDetailPage from "@/components/customer/ProductDetailPage";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  let product;

  try {
    product = await getProductById((await params).id);
  } catch {
    notFound();
  }

  return <ProductDetailPage product={product} />;
}
