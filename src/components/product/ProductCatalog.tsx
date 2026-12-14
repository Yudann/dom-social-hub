"use client";

import { useState } from "react";
import type { Product } from "@/types/product";
import ProductFilter from "./ProductFilter";
import ProductTable from "./ProductTable";

export default function ProductCatalog({ products }: { products: Product[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("active");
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
      (status === "all" ||
        (status === "inactive"
          ? product.status === "inactive"
          : product.status !== "inactive")) &&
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
          setStatus("active");
        }}
      />
      <label className="flex items-center gap-3 text-sm font-medium">
        Status menu
        <select
          aria-label="Status menu"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="min-h-11 rounded-xl border bg-white px-3"
        >
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="all">Semua</option>
        </select>
      </label>
      <p role="status" className="text-sm text-neutral-600">
        Menampilkan {visible.length} dari {products.length} menu.
      </p>
      <ProductTable products={visible} />
    </div>
  );
}
