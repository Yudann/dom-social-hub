export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { getProducts } from "@/services/product.service";
import Menu from "@/components/customer/Menu";
import CustomerRouteSkeleton from "@/components/customer/CustomerRouteSkeleton";

export default function Home({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  return (
    <Suspense fallback={<CustomerRouteSkeleton variant="home" />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const products = await getProducts();
  const tableNumber = table?.trim().slice(0, 20) || null;

  return <Menu products={products} tableNumber={tableNumber} />;
}
