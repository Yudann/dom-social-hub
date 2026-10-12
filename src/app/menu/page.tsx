export const dynamic = "force-dynamic";

import { getProducts } from "@/services/product.service";
import CustomerMenuPage from "@/components/customer/CustomerMenuPage";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const products = await getProducts();
  const tableNumber = table?.trim().slice(0, 20) || null;
  return <CustomerMenuPage products={products} tableNumber={tableNumber} />;
}
