import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/order-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { createSnap, midtransConfig } from "@/lib/midtrans";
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
    midtransConfig(); // Fail before reserving when configuration is missing.
    const admin = getSupabaseAdmin();
    const { data: payment, error } = await admin.rpc(
      "reserve_dom_sandbox_payment",
      { p_order_id: order.id },
    );
    if (error)
      return NextResponse.json(
        {
          message: /dibayar|dibatalkan|tersedia|gateway|stok/i.test(
            error.message,
          )
            ? error.message
            : "Pembayaran belum dapat dimulai.",
        },
        { status: 409 },
      );
    if (payment.snap_token)
      return NextResponse.json({ token: payment.snap_token });
    if (!payment.reserved)
      return NextResponse.json(
        {
          message:
            "Sesi pembayaran sedang dibuat atau perlu rekonsiliasi. Periksa status atau hubungi kasir sebelum membayar ulang.",
        },
        { status: 409 },
      );
    // An uncertain upstream result keeps the reservation; never create a second charge blindly.
    const snap = await createSnap(order, payment.provider_order_id);
    const { error: saveError } = await admin
      .from("payments")
      .update({
        snap_token: snap.token,
        provider_redirect_url: snap.redirectUrl,
      })
      .eq("id", payment.id)
      .eq("provider_order_id", payment.provider_order_id);
    if (saveError) throw saveError;
    return NextResponse.json({ token: snap.token });
  } catch (error) {
    if (error instanceof OrderNotFoundError)
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 },
      );
    return NextResponse.json(
      {
        message:
          "Pembayaran sandbox belum dapat dibuka. Periksa status atau hubungi kasir; jangan membuat pembayaran berulang.",
      },
      { status: 503 },
    );
  }
}
