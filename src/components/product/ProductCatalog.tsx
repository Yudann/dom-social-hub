"use client";

import { useState } from "react";
import type { Product } from "@/types/product";
import ProductFilter from "./ProductFilter";
import ProductTable from "./ProductTable";

export default function ProductCatalog({ products }: { products: Product[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const categories = Array.from(
    new Map(
      products.map((product) => [
        product.category_id,
        {
          id: product.category_id,
          name: product.category?.name || "Tanpa kategori",
        },
      ]),
    ).values(),
  ).sort((a, b) => a.name.localeCompare(b.name, "id"));
  const query = search.trim().toLocaleLowerCase("id-ID");
  const visible = products.filter(
    (product) =>
      (!category || product.category_id === category) &&
      (!query ||
        `${product.name} ${product.description || ""} ${product.category?.name || ""}`
          .toLocaleLowerCase("id-ID")
          .includes(query)),
  );
  return (
    <div className="space-y-4">
      <ProductFilter
        search={search}
        category={category}
        categories={categories}
        onSearchChange={setSearch}
        onCategoryChange={setCategory}
        onReset={() => {
          setSearch("");
          setCategory("");
        }}
      />
      <p role="status" className="text-sm text-neutral-600">
        Menampilkan {visible.length} dari {products.length} menu.
      </p>
      <ProductTable products={visible} />
    </div>
  );
}
