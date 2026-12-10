import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { PaymentMethod } from "@/types/order";

const manualMethods: PaymentMethod[] = ["cash", "transfer", "qris"];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !["cashier", "admin"].includes(user.role)) {
    return NextResponse.json(
      { message: "Hanya kasir yang dapat mengonfirmasi pembayaran." },
      { status: 403 },
    );
  }

  let body: { orderId?: string; method?: PaymentMethod; cashReceived?: number };
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("invalid payload");
    body = value as {
      orderId?: string;
      method?: PaymentMethod;
      cashReceived?: number;
    };
  } catch {
    return NextResponse.json(
      { message: "Permintaan tidak valid." },
      { status: 400 },
    );
  }
  if (
    !body.orderId ||
    !/^[\da-f-]{36}$/i.test(body.orderId) ||
    !body.method ||
    !manualMethods.includes(body.method)
  ) {
    return NextResponse.json(
      { message: "Data pembayaran tidak valid." },
      { status: 400 },
    );
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: order, error: orderReadError } = await admin
      .from("orders")
      .select("id,payment_status,status,total_amount")
      .eq("id", body.orderId)
      .maybeSingle();
    if (orderReadError) throw orderReadError;
    if (!order)
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 },
      );
    if (order.payment_status === "paid")
      return NextResponse.json(
        { message: "Pesanan sudah dibayar." },
        { status: 409 },
      );

    const { data: payment, error: paymentReadError } = await admin
      .from("payments")
      .select(
        "id,amount,payment_status,provider,provider_order_id,provider_session_id",
      )
      .eq("order_id", body.orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (paymentReadError) throw paymentReadError;
    if (!payment || Number(payment.amount) !== Number(order.total_amount)) {
      return NextResponse.json(
        { message: "Rincian pembayaran tidak cocok." },
        { status: 409 },
      );
    }
    if (payment.provider_order_id || payment.provider_session_id) {
      return NextResponse.json(
        {
          message:
            "Pembayaran gateway dikonfirmasi melalui notifikasi gateway.",
        },
        { status: 409 },
      );
    }

    if (
      body.method === "cash" &&
      (!Number.isSafeInteger(body.cashReceived) ||
        Number(body.cashReceived) < Number(order.total_amount) ||
        Number(body.cashReceived) > 2147483647)
    )
      return NextResponse.json(
        { message: "Nominal tunai tidak mencukupi atau tidak valid." },
        { status: 400 },
      );

    const { data: settings, error: settingsError } = await admin
      .from("payment_method_settings")
      .select("code,enabled")
      .eq("code", body.method === "bca_va" ? "transfer" : body.method)
      .maybeSingle();
    if (settingsError) throw settingsError;
    if (!settings?.enabled)
      return NextResponse.json(
        { message: "Metode pembayaran sedang tidak aktif." },
        { status: 409 },
      );

    const { error: confirmError } = await admin.rpc("confirm_manual_payment", {
      p_order_id: order.id,
      p_actor: user.id,
      p_payment_method: body.method,
      p_cash_received: body.method === "cash" ? body.cashReceived : null,
    });
    if (confirmError) {
      const expected =
        /sudah dibayar|gateway|tidak cocok|tidak ditemukan|tidak valid|dibatalkan|Nominal/i.test(
          confirmError.message,
        );
      return NextResponse.json(
        {
          message: expected
            ? confirmError.message
            : "Pembayaran belum dapat dikonfirmasi.",
        },
        { status: expected ? 409 : 503 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "Cashier payment confirmation error:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return NextResponse.json(
      { message: "Pembayaran belum dapat dikonfirmasi." },
      { status: 503 },
    );
  }
}
