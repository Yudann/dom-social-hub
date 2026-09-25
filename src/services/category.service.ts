import { supabase } from "@/lib/supabase";
import { CreateCategoryPayload, UpdateCategoryPayload } from "@/types/category";

function generateSlug(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, "-");
}

export async function getCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select(`
      *,
      products(id)
    `)
    .order("name");

  if (error) throw new Error(error.message);

  return (data ?? []).map((item) => ({
    ...item,
    product_count: item.products?.length ?? 0,
  }));
}

export async function createCategoryService(payload: CreateCategoryPayload) {
  const { data, error } = await supabase
    .from("categories")
    .insert({
      name: payload.name,
      slug: generateSlug(payload.name),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function updateCategoryService(
  id: string,
  payload: UpdateCategoryPayload
) {
  const { data, error } = await supabase
    .from("categories")
    .update({
      name: payload.name,
      slug: generateSlug(payload.name),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteCategoryService(id: string) {
  const { data: products, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("category_id", id);

  if (productError) throw new Error(productError.message);

  if (products && products.length > 0) {
    throw new Error("Category still has products");
  }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  return true;
}
