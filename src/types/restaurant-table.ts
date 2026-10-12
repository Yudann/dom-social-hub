export type RestaurantTableStatus = "available" | "occupied" | "inactive";

export interface RestaurantTable {
  id: string;
  table_number: number;
  capacity: number;
  status: RestaurantTableStatus;
  created_at: string;
}

export interface CreateRestaurantTablePayload {
  table_number: number;
  capacity: number;
  status: RestaurantTableStatus;
}
