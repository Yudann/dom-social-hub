import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
const input = z.object({
  productId: z.uuid(),
  delta: z
    .number()
    .int()
    .min(-1000000)
    .max(1000000)
    .refine((v) => v !== 0),
  reason: z.string().trim().min(3).max(200),
});
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin")
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
      { status: 403 },
    );
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: "Isi perubahan stok dan alasan minimal 3 karakter." },
      { status: 400 },
    );
  const { error } = await getSupabaseAdmin().rpc("adjust_product_stock", {
    p_product_id: parsed.data.productId,
    p_delta: parsed.data.delta,
    p_reason: parsed.data.reason,
    p_actor: user.id,
  });
  return error
    ? NextResponse.json(
        {
          message: /negatif|ditemukan/i.test(error.message)
            ? error.message
            : "Stok belum dapat diperbarui.",
        },
        { status: 409 },
      )
    : NextResponse.json({ success: true });
}
