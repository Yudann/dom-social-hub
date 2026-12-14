import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (user?.role !== "admin")
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
      { status: 403 },
    );
  const { id } = await context.params;
  const body = z
    .object({ active: z.boolean() })
    .safeParse(await request.json().catch(() => null));
  if (!z.uuid().safeParse(id).success || !body.success)
    return NextResponse.json(
      { message: "Produk atau status tidak valid." },
      { status: 400 },
    );
  const { data, error } = await getSupabaseAdmin().rpc(
    "set_dom_product_active",
    { p_product_id: id, p_active: body.data.active, p_actor: user.id },
  );
  return error
    ? NextResponse.json(
        { message: "Status produk gagal diubah. Muat ulang dan coba kembali." },
        { status: 409 },
      )
    : NextResponse.json(data);
}
