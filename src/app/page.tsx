export const dynamic = "force-dynamic";

import { Suspense } from "react";
import Link from "next/link";
import { tableContext } from "@/lib/table-context";
import { getProducts } from "@/services/product.service";
import Menu from "@/components/customer/Menu";
import CustomerRouteSkeleton from "@/components/customer/CustomerRouteSkeleton";
import { siteConfig, siteMapUrl } from "@/lib/site";

export default function Home({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    "@id": `${siteConfig.url}/#cafe`,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    image: `${siteConfig.url}${siteConfig.logo}`,
    logo: `${siteConfig.url}${siteConfig.logo}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig.address.streetAddress,
      addressLocality: siteConfig.address.addressLocality,
      addressRegion: siteConfig.address.addressRegion,
      postalCode: siteConfig.address.postalCode,
      addressCountry: siteConfig.address.addressCountry,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: siteConfig.coordinates.latitude,
      longitude: siteConfig.coordinates.longitude,
    },
    hasMap: siteMapUrl,
    sameAs: Object.values(siteConfig.socials),
    menu: `${siteConfig.url}/menu`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={<CustomerRouteSkeleton variant="home" />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function HomeContent({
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

  return <Menu products={products} tableNumber={tableNumber} />;
}
