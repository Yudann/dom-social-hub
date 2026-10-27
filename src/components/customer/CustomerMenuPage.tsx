"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Coffee, Grid2X2, Plus, RotateCcw, Search, SlidersHorizontal, Utensils, X, type LucideIcon } from "lucide-react";
import { Product } from "@/types/product";
import { useCart } from "@/stores/cart";
import CustomerBottomNav from "./CustomerBottomNav";
import FloatingCartBar from "./FloatingCartBar";
import BrandLogo from "@/components/brand/BrandLogo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const plainWaterProduct = /air\s*(?:mineral|putih|kemasan)|mineral\s*water|\b(?:aqua|le\s*minerale|ades|cleo|evian|pristine|vit)\b/i;
const preferredCategoryOrder = ["main course", "appetizer", "beverage"];

function sortCategoryNames(names: string[]) {
  return names.sort((a, b) => {
    const aRank = preferredCategoryOrder.indexOf(a.toLowerCase());
    const bRank = preferredCategoryOrder.indexOf(b.toLowerCase());
    const normalizedARank = aRank === -1 ? preferredCategoryOrder.length : aRank;
    const normalizedBRank = bRank === -1 ? preferredCategoryOrder.length : bRank;
    return normalizedARank - normalizedBRank || a.localeCompare(b, "id");
  });
}

export default function CustomerMenuPage({ products, tableNumber }: { products: Product[]; tableNumber?: string | null }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<"default" | "price-asc" | "price-desc" | "name-asc">("default");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [draftSortOrder, setDraftSortOrder] = useState(sortOrder);
  const [draftAvailableOnly, setDraftAvailableOnly] = useState(availableOnly);
  const { add, setTableNumber } = useCart();
  const categories = useMemo(() => {
    const grouped = new Map<string, Product[]>();
    products.forEach((product) => {
      const name = product.category?.name ?? "Lainnya";
      const existing = grouped.get(name);
      if (existing) existing.push(product);
      else grouped.set(name, [product]);
    });

    return [
      { name: "Semua", imageUrl: null },
      ...sortCategoryNames(Array.from(grouped.keys())).map((name) => {
        const categoryProducts = grouped.get(name)!;
        return {
          name,
          imageUrl:
            categoryProducts.find((product) => product.stock > 0 && product.image_url && !plainWaterProduct.test(product.name))?.image_url ??
            categoryProducts.find((product) => product.image_url && !plainWaterProduct.test(product.name))?.image_url ??
            null,
        };
      }),
    ];
  }, [products]);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "Semua" || (product.category?.name ?? "Lainnya") === category;
    const matchesQuery = product.name.toLowerCase().includes(query.toLowerCase());
    const matchesAvailability = !availableOnly || product.stock > 0;
    return matchesCategory && matchesQuery && matchesAvailability;
  }).sort((a, b) => {
    if (sortOrder === "price-asc") return a.price - b.price;
    if (sortOrder === "price-desc") return b.price - a.price;
    if (sortOrder === "name-asc") return a.name.localeCompare(b.name, "id");
    return 0;
  }), [availableOnly, category, products, query, sortOrder]);
  const availableProducts = filtered.filter((product) => product.stock > 0);
  const unavailableProducts = filtered.filter((product) => product.stock <= 0);
  const availableGroups = availableProducts.reduce<Record<string, Product[]>>((groups, product) => {
    const key = product.category?.name ?? "Lainnya";
    (groups[key] ??= []).push(product);
    return groups;
  }, {});

  useEffect(() => {
    if (tableNumber) setTableNumber(tableNumber);
  }, [setTableNumber, tableNumber]);

  const activeFilterCount = Number(sortOrder !== "default") + Number(availableOnly);

  function openFilters() {
    setDraftSortOrder(sortOrder);
    setDraftAvailableOnly(availableOnly);
    setFiltersOpen(true);
  }

  function resetDraftFilters() {
    setDraftSortOrder("default");
    setDraftAvailableOnly(false);
  }

  function applyFilters() {
    setSortOrder(draftSortOrder);
    setAvailableOnly(draftAvailableOnly);
    setFiltersOpen(false);
  }

  return (
    <main className="min-h-screen bg-brand-paper px-4 pb-32 pt-7 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <BrandLogo className="mb-2 w-24" priority />
            <h1 className="mt-1 text-3xl font-bold tracking-[-0.04em] text-brand-dark">Menu</h1>
          </div>
          <Link href="/" className="rounded-full p-2 text-brand-red hover:bg-white" aria-label="Kembali ke home">
            <ArrowRight className="size-5 rotate-180" />
          </Link>
        </div>

        <div className="mt-6 flex min-h-12 items-center gap-2 rounded-full bg-white px-4 shadow-sm ring-1 ring-black/5 focus-within:ring-2 focus-within:ring-brand-red/30">
          <Search className="size-5 shrink-0 text-neutral-400" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Cari menu" placeholder="Cari menu favoritmu..." className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-neutral-400" />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red" aria-label="Hapus pencarian">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={openFilters}
            aria-label={activeFilterCount ? `Filter menu, ${activeFilterCount} filter aktif` : "Filter menu"}
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            className={`relative flex size-9 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${activeFilterCount ? "bg-brand-blush text-brand-red" : "text-neutral-500 hover:bg-neutral-100 hover:text-brand-red"}`}
          >
            <SlidersHorizontal className="size-5" aria-hidden="true" />
            {activeFilterCount > 0 && <span className="absolute right-0.5 top-0.5 size-2 rounded-full bg-brand-red ring-2 ring-white" aria-hidden="true" />}
          </button>
        </div>

        <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
          <SheetContent side="bottom" className="max-h-[88dvh] gap-0 overflow-y-auto rounded-t-3xl border-neutral-200 bg-white p-0 sm:left-1/2 sm:right-auto sm:w-full sm:max-w-lg sm:-translate-x-1/2 sm:rounded-3xl">
            <SheetHeader className="border-b border-neutral-100 px-5 pb-4 pt-6 text-left sm:px-6">
              <SheetTitle className="text-lg font-bold text-brand-dark">Filter menu</SheetTitle>
              <SheetDescription className="text-sm text-neutral-500">Atur urutan dan ketersediaan menu yang ingin kamu lihat.</SheetDescription>
            </SheetHeader>

            <div className="space-y-6 px-5 py-5 sm:px-6">
              <fieldset>
                <legend className="text-sm font-semibold text-brand-dark">Urutkan menu</legend>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {([
                    ["default", "Urutan menu"],
                    ["price-asc", "Harga terendah"],
                    ["price-desc", "Harga tertinggi"],
                    ["name-asc", "Nama A–Z"],
                  ] as const).map(([value, label]) => {
                    const selected = draftSortOrder === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setDraftSortOrder(value)}
                        className={`flex min-h-11 items-center justify-between rounded-xl border px-3 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${selected ? "border-brand-red bg-brand-blush text-brand-red" : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"}`}
                      >
                        {label}
                        {selected && <Check className="ml-2 size-4 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-neutral-200 px-4 py-3 focus-within:ring-2 focus-within:ring-brand-red/30">
                <span>
                  <span className="block text-sm font-semibold text-brand-dark">Menu tersedia saja</span>
                  <span className="mt-0.5 block text-xs text-neutral-500">Sembunyikan menu yang sedang habis.</span>
                </span>
                <input
                  type="checkbox"
                  checked={draftAvailableOnly}
                  onChange={(event) => setDraftAvailableOnly(event.target.checked)}
                  className="size-5 shrink-0 accent-brand-red"
                />
              </label>
            </div>

            <div className="sticky bottom-0 flex gap-3 border-t border-neutral-100 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
              <button type="button" onClick={resetDraftFilters} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-neutral-200 px-5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2">
                <RotateCcw className="size-4" aria-hidden="true" /> Reset
              </button>
              <button type="button" onClick={applyFilters} className="min-h-12 flex-1 rounded-full bg-brand-red px-5 text-sm font-bold text-white transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2">
                Tampilkan menu
              </button>
            </div>
          </SheetContent>
        </Sheet>

        <div className="mt-5 flex snap-x gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter kategori">
          {categories.map(({ name, imageUrl }) => {
            const active = category === name;
            const normalizedName = name.toLowerCase();
            const FallbackIcon = name === "Semua"
              ? Grid2X2
              : !/non[\s-]*kopi/.test(normalizedName) && /kopi|coffee|minuman|drink|beverage/.test(normalizedName)
                ? Coffee
                : Utensils;

            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(name)}
                className={`inline-flex min-h-12 snap-start items-center gap-2.5 whitespace-nowrap rounded-full border px-3 pr-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2 ${active ? "border-brand-red bg-brand-red text-white shadow-sm" : "border-black/5 bg-white text-neutral-600 hover:border-brand-red/20 hover:text-brand-red"}`}
              >
                <span className={`flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full ${active ? "bg-white/15" : "bg-brand-blush"}`}>
                  {imageUrl ? (
                    <CategoryThumbnail src={imageUrl} active={active} FallbackIcon={FallbackIcon} />
                  ) : (
                    <FallbackIcon className={`size-4 ${active ? "text-white" : "text-brand-red"}`} aria-hidden="true" />
                  )}
                </span>
                <span>{name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 space-y-8">
          {filtered.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 text-center text-sm text-neutral-500">Menu tidak ditemukan.</div>
          ) : (
            <>
              {sortCategoryNames(Object.keys(availableGroups)).map((group) => (
                <section key={group}>
                  <h2 className="text-lg font-bold text-brand-dark">{group}</h2>
                  <div className="mt-4 space-y-3">
                    {availableGroups[group].map((product) => (
                      <MenuProductCard key={product.id} product={product} onAdd={add} />
                    ))}
                  </div>
                </section>
              ))}
              {unavailableProducts.length > 0 && (
                <section className="border-t border-black/5 pt-6" aria-label="Menu sedang habis">
                  <div className="space-y-3">
                    {unavailableProducts.map((product) => (
                      <MenuProductCard key={product.id} product={product} unavailable onAdd={add} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      <FloatingCartBar />
      <CustomerBottomNav />
    </main>
  );
}

function MenuProductCard({
  product,
  unavailable = false,
  onAdd,
}: {
  product: Product;
  unavailable?: boolean;
  onAdd: (product: Product) => void;
}) {
  return (
    <article className={`flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5 ${unavailable ? "opacity-75" : ""}`}>
      <Link href={`/menu/${product.id}`} className="shrink-0">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            width={160}
            height={160}
            unoptimized
            className={`size-20 rounded-xl object-cover ${unavailable ? "grayscale-[25%]" : ""}`}
          />
        ) : (
          <div className="flex size-20 items-center justify-center rounded-xl bg-brand-blush text-xs text-brand-red">No image</div>
        )}
      </Link>
      <Link href={`/menu/${product.id}`} className="min-w-0 flex-1">
        <h3 className="font-bold text-brand-dark">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-neutral-500">{product.description || "Pilihan Dom Social Hub yang dibuat untuk menemani harimu."}</p>
        <p className="mt-1 text-sm font-bold text-brand-red">Rp{product.price.toLocaleString("id-ID")}</p>
      </Link>
      {unavailable ? (
        <span className="shrink-0 rounded-full bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-500">Sedang habis</span>
      ) : (
        <button type="button" onClick={() => onAdd(product)} aria-label={`Tambah ${product.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-red text-white transition hover:bg-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red focus-visible:ring-offset-2">
          <Plus className="size-4" aria-hidden="true" />
        </button>
      )}
    </article>
  );
}

function CategoryThumbnail({ src, active, FallbackIcon }: { src: string; active: boolean; FallbackIcon: LucideIcon }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <FallbackIcon className={`size-4 ${active ? "text-white" : "text-brand-red"}`} aria-hidden="true" />;
  }

  return (
    <Image
      src={src}
      alt=""
      width={64}
      height={64}
      unoptimized
      onError={() => setFailed(true)}
      className="size-8 rounded-full object-cover"
    />
  );
}
