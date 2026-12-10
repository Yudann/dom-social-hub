import { z } from "zod";

// A metadata patch must never carry an old stock/status snapshot from an edit form.
export const productMetadataSchema = z.object({
  name: z.string().trim().min(1, "Nama menu wajib diisi").max(150).optional(),
  category_id: z.uuid("Kategori tidak valid").optional(),
  description: z.string().max(2000).nullable().optional(),
  price: z
    .number()
    .int("Harga harus berupa rupiah bulat")
    .min(0)
    .max(2147483647)
    .optional(),
  station: z.enum(["kitchen", "bar"]).optional(),
  image_url: z.url().nullable().optional(),
});

export const productSchema = productMetadataSchema
  .required({
    name: true,
    category_id: true,
    price: true,
    station: true,
  })
  .extend({
    stock: z
      .number()
      .int("Stok harus berupa bilangan bulat")
      .min(0)
      .max(2147483647),
  });

export type ProductInput = z.infer<typeof productSchema>;
