import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json(
      { message: "Akses staf diperlukan." },
      { status: 401 },
    );
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) ||
    !["processing", "ready", "completed", "cancelled"].includes(body?.status)
  )
    return NextResponse.json(
      { message: "Status pesanan tidak valid." },
      { status: 400 },
    );
  const { error } = await getSupabaseAdmin().rpc("advance_dom_order", {
    p_order_id: id,
    p_status: body.status,
    p_actor: user.id,
  });
  if (error)
    return NextResponse.json(
      {
        message: /belum dibayar|Station|tahap|gateway|lunas|ditemukan/i.test(
          error.message,
        )
          ? error.message
          : "Status pesanan belum dapat diperbarui.",
      },
      { status: 409 },
    );
  return NextResponse.json({ success: true });
}
