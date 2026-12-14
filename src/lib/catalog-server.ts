import "server-only";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { Product } from "@/types/product";

export async function getAdminProducts(): Promise<Product[]> {
  if ((await getCurrentUser())?.role !== "admin")
    throw new Error("Akses admin diperlukan.");
  const query = getSupabaseAdmin()
    .from("products")
    .select("*,variants:product_variants(*),category:categories(id,name,slug)")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  const products: Product[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await query.range(offset, offset + 499);
    if (error) throw new Error("Katalog admin belum dapat dimuat.");
    products.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  return products;
}
