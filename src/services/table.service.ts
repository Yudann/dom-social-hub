import { supabase } from "@/lib/supabase";

export async function getRestaurantTables() {
  const { data, error } = await supabase
    .from("restaurant_tables")
    .select("*")
    .order("table_number");

  if (error) throw new Error(error.message);

  return data ?? [];
}
