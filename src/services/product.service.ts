import { supabase } from "@/lib/supabase";
import { uploadProductImage } from "./image.service";
import { CreateProductPayload, UpdateProductPayload } from "@/types/product";
import { Product } from "@/types/product";
import {
  productMetadataSchema,
  productSchema,
} from "@/validation/product.schema";

function calculateStockStatus(stock: number) {
  if (stock === 0) return "out_of_stock";
  if (stock <= 10) return "low_stock";
  return "available";
}

export async function getProducts() {
  let { data, error } = await supabase
    .from("products")
    .select(
      `
      *,
      variants:product_variants(*),
      category:categories(
        id,
        name,
        slug
      )
    `,
    )
    .neq("status", "inactive")
    .order("created_at", { ascending: false });

  if (
    error?.code === "PGRST200" &&
    error.message.includes("product_variants")
  ) {
    const legacy = await supabase
      .from("products")
      .select("*,category:categories(id,name,slug)")
      .neq("status", "inactive")
      .order("created_at", { ascending: false });
    data = legacy.data;
    error = legacy.error;
  }
  if (error) throw new Error(error.message);

  return data ?? [];
}

export async function getProductById(id: string) {
  let { data, error } = await supabase
    .from("products")
    .select(
      `
      *,
      variants:product_variants(*),
      category:categories(
        id,
        name,
        slug
      )
    `,
    )
    .eq("id", id)
    .neq("status", "inactive")
    .single();

  if (
    error?.code === "PGRST200" &&
    error.message.includes("product_variants")
  ) {
    const legacy = await supabase
      .from("products")
      .select("*,category:categories(id,name,slug)")
      .eq("id", id)
      .neq("status", "inactive")
      .single();
    data = legacy.data;
    error = legacy.error;
  }
  if (error) throw new Error(error.message);

  if (!data) throw new Error("Produk tidak ditemukan");
  return data;
}

export async function createProductService(
  payload: CreateProductPayload,
  file?: File,
) {
  const validated = productSchema.safeParse(payload);
  if (!validated.success)
    throw new Error(
      validated.error.issues[0]?.message || "Data produk tidak valid.",
    );
  let image_url: string | null = null;

  if (file && file.size > 0) {
    image_url = await uploadProductImage(file);
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      ...validated.data,
      image_url,
      status: calculateStockStatus(validated.data.stock),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function updateProductService(
  id: string,
  payload: UpdateProductPayload,
  file?: File,
) {
  const validated = productMetadataSchema.safeParse(payload);
  if (!validated.success)
    throw new Error(
      validated.error.issues[0]?.message || "Data produk tidak valid.",
    );
  let image_url = validated.data.image_url;

  if (file && file.size > 0) {
    image_url = await uploadProductImage(file);
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      ...validated.data,
      image_url,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteProductService(id: string) {
  const { error } = await supabase
    .from("products")
    .update({
      status: "inactive",
    })
    .eq("id", id);

  if (error) throw new Error(error.message);

  return true;
}

export async function getProductStats() {
  const { data, error } = await supabase
    .from("products")
    .select("id, stock, status")
    .neq("status", "inactive");

  if (error) {
    throw new Error(error.message);
  }

  const products = data ?? [];

  return {
    total: products.length,

    available: products.filter((p) => p.status === "available").length,

    lowStock: products.filter((p) => p.stock > 0 && p.stock <= 10).length,

    outOfStock: products.filter((p) => p.stock === 0).length,
  };
}

export async function getProductsGrouped() {
  const products = (await getProducts()) as Product[];

  const grouped = (products ?? []).reduce(
    (acc: Record<string, Product[]>, product: Product) => {
      const category = product.category?.name ?? "Other";

      if (!acc[category]) {
        acc[category] = [];
      }

      acc[category].push(product);

      return acc;
    },
    {},
  );

  return Object.entries(grouped).map(([category, products]) => ({
    category,
    products,
  }));
}
