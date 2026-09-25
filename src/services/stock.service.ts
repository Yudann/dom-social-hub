import { supabase } from "@/lib/supabase";

export async function addStockMovement(payload: Record<string, unknown>) {
  const { data, error } = await supabase
    .from("stock_movements")
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}
