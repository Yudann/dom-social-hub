export const dynamic = "force-dynamic";

import Link from "next/link";
import { tableContext } from "@/lib/table-context";
import { getProducts } from "@/services/product.service";
import CustomerMenuPage from "@/components/customer/CustomerMenuPage";

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const { table } = await searchParams;
  const products = await getProducts();
  const { tableNumber, error } = await tableContext(table);
  if (error)
    return (
      <main className="mx-auto max-w-xl space-y-4 p-6">
        <h1 className="text-xl font-bold">Periksa QR meja</h1>
        <p role="alert">{error}</p>
        <Link href="/menu">Buka menu tanpa meja</Link>
      </main>
    );
  return <CustomerMenuPage products={products} tableNumber={tableNumber} />;
}
