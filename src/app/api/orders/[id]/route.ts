import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function DELETE(_request: Request, context: RouteContext<"/api/orders/[id]">) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    return NextResponse.json({ message: "Hanya admin yang dapat menghapus pesanan." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
    return NextResponse.json({ message: "ID pesanan tidak valid." }, { status: 400 });
  }

  try {
    const { error } = await getSupabaseAdmin().rpc("delete_pending_order", { p_order_id: id });
    if (error) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete order error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Pesanan belum dapat dihapus. Pastikan SQL dan konfigurasi server sudah siap." }, { status: 503 });
  }
}
