import { z } from "zod";

export const productSchema = z.object({
  name: z.string().min(3),
  category_id: z.string().min(1),
  description: z.string().optional(),
  price: z.number().min(0),
  stock: z.number().min(0),
});

export type ProductInput = z.infer<typeof productSchema>;