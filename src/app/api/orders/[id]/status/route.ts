import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { OrderStatus, StaffRole } from "@/types/order";

const statuses: OrderStatus[] = ["pending", "processing", "ready", "completed", "cancelled"];
const staffRoles: StaffRole[] = ["admin", "cashier", "kitchen", "bar"];

const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  pending: "processing",
  processing: "ready",
  ready: "completed",
  completed: null,
  cancelled: null,
};

export async function PATCH(request: Request, context: RouteContext<"/api/orders/[id]/status">) {
  const user = await getCurrentUser();
  if (!user || !staffRoles.includes(user.role)) {
    return NextResponse.json({ message: "Login staff diperlukan untuk mengubah status order." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
    return NextResponse.json({ message: "ID pesanan tidak valid." }, { status: 400 });
  }

  let body: { status?: OrderStatus };
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid payload");
    body = value as { status?: OrderStatus };
  } catch {
    return NextResponse.json({ message: "Status order tidak valid." }, { status: 400 });
  }
  if (!body.status || !statuses.includes(body.status)) {
    return NextResponse.json({ message: "Status order tidak valid." }, { status: 400 });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: order, error: readError } = await admin
      .from("orders")
      .select("id,status")
      .eq("id", id)
      .maybeSingle();
    if (readError) throw readError;
    if (!order) return NextResponse.json({ message: "Pesanan tidak ditemukan." }, { status: 404 });

    if ((user.role === "kitchen" || user.role === "bar") && nextStatus[order.status as OrderStatus] !== body.status) {
      return NextResponse.json({ message: "Status hanya dapat dilanjutkan ke tahap berikutnya." }, { status: 409 });
    }

    const { error: updateError } = await admin
      .from("orders")
      .update({ status: body.status })
      .eq("id", id);
    if (updateError) throw updateError;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update order status error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Status order belum dapat diperbarui." }, { status: 503 });
  }
}
