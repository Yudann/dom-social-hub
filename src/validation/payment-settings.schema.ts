import { z } from "zod";
export const paymentChoicesSchema = z
  .array(
    z.object({
      code: z.enum(["cash", "transfer", "qris", "midtrans"]),
      enabled: z.boolean(),
      customer_enabled: z.boolean(),
      instructions: z.string().trim().max(1000).optional(),
      bank_name: z.string().trim().max(100).optional(),
      account_name: z.string().trim().max(150).optional(),
      account_number: z.string().trim().max(80).optional(),
    }),
  )
  .length(4)
  .superRefine((rows, context) => {
    if (
      new Set(rows.map((row) => row.code)).size !== 4 ||
      !rows.some((row) => row.customer_enabled) ||
      !rows.some((row) => row.enabled) ||
      rows.some(
        (row) =>
          row.customer_enabled &&
          (!row.enabled || !["cash", "midtrans"].includes(row.code)),
      )
    ) {
      context.addIssue({
        code: "custom",
        message: "Aktifkan pilihan pelanggan dan metode kasir yang valid.",
      });
    }
  });
