export const dynamic = "force-dynamic";

import { getProducts } from "@/services/product.service";
import Menu from "@/components/customer/Menu";

export default async function Home({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const products = await getProducts();
  const tableNumber = table?.trim().slice(0, 20) || null;

  return <Menu products={products} tableNumber={tableNumber} />;
}
