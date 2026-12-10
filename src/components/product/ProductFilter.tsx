"use client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Props = {
  search: string;
  category: string;
  categories: { id: string; name: string }[];
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onReset: () => void;
};
export default function ProductFilter({
  search,
  category,
  categories,
  onSearchChange,
  onCategoryChange,
  onReset,
}: Props) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end">
      <label className="flex-1 text-sm font-medium">
        Cari menu
        <Input
          type="search"
          placeholder="Nama, deskripsi, atau kategori…"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="mt-1 min-h-11"
        />
      </label>
      <label className="text-sm font-medium">
        Kategori
        <select
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="mt-1 h-11 w-full rounded-md border bg-white px-3 md:w-56"
        >
          <option value="">Semua kategori</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <Button
        type="button"
        variant="outline"
        className="min-h-11"
        disabled={!search && !category}
        onClick={onReset}
      >
        Reset filter
      </Button>
    </div>
  );
}
