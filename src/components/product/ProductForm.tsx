"use client";

import { useEffect, useRef, useState } from "react";
import VariantEditor from "./VariantEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Product } from "@/types/product";
import {
  createProductService,
  updateProductService,
} from "@/services/product.service";
import { getCategories } from "@/services/category.service";
import { useRouter } from "next/navigation";
import Notification from "@/components/ui/Notification";
import Image from "next/image";
import Link from "next/link";

type Category = {
  id: string;
  name: string;
};

export default function ProductForm({
  product,
  onSuccess,
}: {
  product?: Product;
  onSuccess?: () => void;
}) {
  const router = useRouter();
  const creationId = useRef<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(product?.image_url ?? null);
  const [file, setFile] = useState<File | undefined>();
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await getCategories();

        setCategories(data);
      } catch (error) {
        console.error("Failed load categories", error);
      }
    }

    loadCategories();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    const formData = new FormData(e.currentTarget);
    try {
      setLoading(true);
      setError("");

      const payload = {
        name: String(formData.get("name")),
        category_id: String(formData.get("category_id")),
        price: Number(formData.get("price")),
        station: String(formData.get("station")) as "kitchen" | "bar",
        description: String(formData.get("description") || ""),
      };

      if (product) {
        await updateProductService(product.id, payload, file);
      } else {
        creationId.current ??= crypto.randomUUID();
        await createProductService(
          { ...payload, stock: Number(formData.get("stock")) },
          file,
          creationId.current,
        );
      }

      router.refresh();
      onSuccess?.();
    } catch (error) {
      console.error(error);
      setError(
        error instanceof Error ? error.message : "Produk gagal disimpan",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <>
            <Notification type="error" message={error} />
            <p className="text-sm text-neutral-600">
              Jangan tutup form jika hasil simpan belum pasti. Coba kembali di
              sini untuk memakai identitas produk dan unggahan yang sama.
              Setelah muat ulang, periksa katalog sebelum membuat produk baru.
              Gambar lama tidak dihapus.
            </p>
          </>
        )}
        {preview ? (
          <Image
            src={preview}
            alt="Preview"
            width={128}
            height={128}
            unoptimized
            className="h-32 w-32 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">
            No Image
          </div>
        )}

        <Input
          name="image"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const selected = e.target.files?.[0];

            if (selected) {
              setFile(selected);
              setPreview(URL.createObjectURL(selected));
            }
          }}
        />

        <Input
          name="name"
          placeholder="Product name"
          defaultValue={product?.name}
          required
        />

        <select
          name="category_id"
          defaultValue={product?.category_id ?? ""}
          className="h-10 w-full rounded-md border px-3 text-sm"
          required
        >
          <option value="" disabled>
            Select category
          </option>

          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <Input
          name="price"
          type="number"
          min={0}
          step={1}
          placeholder="Price"
          defaultValue={product?.price}
          required
        />

        {product ? (
          <div className="rounded-xl bg-neutral-50 p-3 text-sm">
            <p>
              Stok saat form dibuka: <b>{product.stock}</b>
            </p>
            <p className="mt-1 text-neutral-600">
              Perubahan nama, harga, dan foto tidak mengubah saldo stok.
            </p>
            <Link
              href="/admin/stocks"
              className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand-red underline"
            >
              Sesuaikan saldo di halaman stok
            </Link>
          </div>
        ) : (
          <label className="block text-sm font-medium">
            Stok awal
            <Input
              name="stock"
              type="number"
              min={0}
              step={1}
              placeholder="Jumlah stok awal"
              defaultValue={0}
              required
              className="mt-2"
            />
          </label>
        )}

        <select
          name="station"
          defaultValue={product?.station ?? "kitchen"}
          className="h-10 w-full rounded-md border px-3 text-sm"
          required
        >
          <option value="kitchen">Kitchen / makanan</option>
          <option value="bar">Bar / minuman</option>
        </select>

        <Input
          name="description"
          placeholder="Description"
          defaultValue={product?.description ?? ""}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Saving..." : "Save Product"}
        </Button>
      </form>
      {product && (
        <VariantEditor
          productId={product.id}
          initial={product.variants ?? []}
        />
      )}
    </>
  );
}
