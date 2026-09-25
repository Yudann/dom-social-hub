import ProductHeader from "./ProductHeader";
import ProductStats from "./ProductStats";
import ProductFilter from "./ProductFilter";
import ProductTable from "./ProductTable";
import ProductDialog from "./ProductDialog";

import { Product } from "@/types/product";

interface Props {
  products: Product[];
}

export default function ProductPage({ products }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <ProductHeader />

        <ProductDialog />
      </div>

      <ProductStats products={products} />

      <ProductFilter products={products} />

      <ProductTable products={products} />
    </div>
  );
}
