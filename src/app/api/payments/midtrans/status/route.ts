import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/order-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { currentMidtransStatus, applyMidtransStatus } from "@/lib/midtrans";
import { OrderNotFoundError } from "@/lib/order-access";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.orderId !== "string")
    return NextResponse.json(
      { message: "Nomor pesanan tidak valid." },
      { status: 400 },
    );
  try {
    const order = await getOrderById(body.orderId);
    const { data, error } = await getSupabaseAdmin()
      .from("payments")
      .select("provider_order_id")
      .eq("order_id", order.id)
      .eq("provider", "midtrans")
      .maybeSingle();
    if (error || !data?.provider_order_id)
      return NextResponse.json(
        { message: "Belum ada transaksi gateway." },
        { status: 409 },
      );
    const current = await currentMidtransStatus(data.provider_order_id);
    if (current.order_id !== data.provider_order_id)
      throw new Error("Invalid reference");
    await applyMidtransStatus(current);
    return NextResponse.json({ verified: true });
  } catch (error) {
    if (error instanceof OrderNotFoundError)
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 },
      );
    return NextResponse.json(
      {
        message: "Konfirmasi belum tersedia. Status terakhir tetap tersimpan.",
      },
      { status: 503 },
    );
  }
}
