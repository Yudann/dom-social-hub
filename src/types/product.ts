import type { Variant } from "@/lib/cart-items";
import { Category } from "./category";

export type ProductStatus =
  | "available"
  | "low_stock"
  | "out_of_stock"
  | "inactive";

export type ProductStation = "kitchen" | "bar";

export interface Product {
  id: string;
  variants?: Variant[];

  category_id: string;

  name: string;

  description: string | null;

  image_url: string | null;

  price: number;

  stock: number;

  status: ProductStatus;
  station?: ProductStation | null;

  category?: Category;

  created_at: string;

  updated_at: string;
}

export interface CreateProductPayload {
  category_id: string;

  name: string;

  description?: string | null;

  image_url?: string | null;

  price: number;

  stock: number;
  station?: ProductStation | null;
}

export interface UpdateProductPayload {
  category_id?: string;

  name?: string;

  description?: string | null;

  image_url?: string | null;

  price?: number;

  station?: ProductStation | null;
}
