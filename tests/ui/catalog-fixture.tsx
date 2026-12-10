import ProductCatalog from "@/components/product/ProductCatalog";
import VariantEditor from "@/components/product/VariantEditor";
import type { Product } from "@/types/product";
const products = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    name: "Kopi QA",
    category_id: "coffee",
    category: { id: "coffee", name: "Kopi", slug: "kopi" },
    price: 20000,
    stock: 4,
    status: "low_stock",
    image_url: null,
    description: "Arabika",
    created_at: "",
    updated_at: "",
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    name: "Roti QA",
    category_id: "food",
    category: { id: "food", name: "Makanan", slug: "makanan" },
    price: 15000,
    stock: 12,
    status: "available",
    image_url: null,
    description: "Panggang",
    created_at: "",
    updated_at: "",
  },
] as Product[];
export default function Page() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl space-y-8 p-4">
      <h1>Fixture UI lokal</h1>
      <ProductCatalog products={products} />
      <VariantEditor
        productId={products[0].id}
        initial={[
          {
            id: "30000000-0000-4000-8000-000000000003",
            name: "Besar",
            price_adjustment: 5000,
            active: true,
          },
        ]}
      />
    </main>
  );
}
