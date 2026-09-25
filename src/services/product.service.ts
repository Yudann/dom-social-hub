import { supabase } from "@/lib/supabase";
import { uploadProductImage } from "./image.service";
import {
  CreateProductPayload,
  UpdateProductPayload,
} from "@/types/product";

function calculateStockStatus(stock: number) {
  if (stock === 0) return "out_of_stock";
  if (stock <= 10) return "low_stock";
  return "available";
}

export async function getProducts() {
  const { data, error } = await supabase
    .from("products")
    .select(`
      *,
      category:categories(
        id,
        name,
        slug
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}

export async function getProductById(id: string) {
  const { data, error } = await supabase
    .from("products")
    .select(`
      *,
      category:categories(
        id,
        name,
        slug
      )
    `)
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function createProductService(
  payload: CreateProductPayload,
  file?: File
) {
  let image_url: string | null = null;

  if (file && file.size > 0) {
    image_url = await uploadProductImage(file);
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      ...payload,
      image_url,
      status: calculateStockStatus(payload.stock),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function updateProductService(
  id: string,
  payload: UpdateProductPayload,
  file?: File
) {
  let image_url = payload.image_url;

  if (file && file.size > 0) {
    image_url = await uploadProductImage(file);
  }

  const stock = payload.stock ?? 0;

  const { data, error } = await supabase
    .from("products")
    .update({
      ...payload,
      image_url,
      status: calculateStockStatus(stock),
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
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  return true;
}
