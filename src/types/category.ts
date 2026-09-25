export interface Category {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
  product_count?: number;
}

export interface CreateCategoryPayload {
  name: string;
}

export interface UpdateCategoryPayload {
  name: string;
}
