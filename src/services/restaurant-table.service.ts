import { supabase } from "@/lib/supabase";
import { CreateRestaurantTablePayload, RestaurantTable, RestaurantTableStatus } from "@/types/restaurant-table";

export async function getRestaurantTables(): Promise<RestaurantTable[]> {
  const { data, error } = await supabase
    .from("restaurant_tables")
    .select("id, table_number, capacity, status, created_at")
    .order("table_number");

  if (error) throw new Error(error.message);
  return (data ?? []) as RestaurantTable[];
}

export async function createRestaurantTable(payload: CreateRestaurantTablePayload) {
  const { data, error } = await supabase
    .from("restaurant_tables")
    .insert(payload)
    .select("id, table_number, capacity, status, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data as RestaurantTable;
}

export async function updateRestaurantTable(
  id: string,
  payload: Partial<CreateRestaurantTablePayload>,
) {
  const { data, error } = await supabase
    .from("restaurant_tables")
    .update(payload)
    .eq("id", id)
    .select("id, table_number, capacity, status, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data as RestaurantTable;
}

export async function deleteRestaurantTable(id: string) {
  const { error } = await supabase.from("restaurant_tables").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export function isRestaurantTableStatus(value: string): value is RestaurantTableStatus {
  return value === "available" || value === "occupied" || value === "inactive";
}
