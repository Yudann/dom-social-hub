import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { createXenditPaymentSession, XenditApiError } from "@/lib/xendit";

export const runtime = "nodejs";

type OrderItemRow = {
  product_id: string;
  quantity: number;
  price: number;
  product: { name: string } | { name: string }[] | null;
};

export async function POST(request: Request) {
  let body: { orderId?: string };
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid payload");
    body = value as { orderId?: string };
  } catch {
    return NextResponse.json({ message: "Permintaan tidak valid." }, { status: 400 });
  }

  if (!body.orderId || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.orderId)) {
    return NextResponse.json({ message: "Nomor pesanan tidak valid." }, { status: 400 });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("id,order_number,customer_name,source,payment_method,payment_status,status,total_amount,order_items(product_id,quantity,price,subtotal,product:products(name))")
      .eq("id", body.orderId)
      .maybeSingle();

    if (orderError) throw orderError;
    if (!order) return NextResponse.json({ message: "Pesanan tidak ditemukan." }, { status: 404 });
    if (order.payment_status === "paid") {
      return NextResponse.json({ message: "Pesanan ini sudah dibayar." }, { status: 409 });
    }
    if (order.status === "cancelled") {
      return NextResponse.json({ message: "Pesanan yang dibatalkan tidak dapat dibayar." }, { status: 409 });
    }

    const isCashierPendingOrder = order.source === "cashier" && order.payment_method === "pending";
    if (order.payment_method !== "xendit" && !isCashierPendingOrder) {
      return NextResponse.json({ message: "Metode pesanan ini bukan pembayaran Xendit." }, { status: 409 });
    }

    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select("id,payment_status,amount,provider,provider_order_id,provider_session_id,provider_redirect_url")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (paymentError) throw paymentError;
    if (!payment) return NextResponse.json({ message: "Data pembayaran pesanan tidak ditemukan." }, { status: 409 });
    if (payment.payment_status === "paid") {
      return NextResponse.json({ message: "Pesanan ini sudah dibayar." }, { status: 409 });
    }
    if (payment.provider_order_id && payment.payment_status !== "failed") {
      if (payment.provider_redirect_url) return NextResponse.json({ redirectUrl: payment.provider_redirect_url });
      return NextResponse.json({ message: "Sesi pembayaran sedang dibuat. Coba lagi sebentar." }, { status: 409 });
    }

    const items = (order.order_items ?? []) as unknown as OrderItemRow[];
    const itemTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = Number(order.total_amount);
    if (!Number.isSafeInteger(total) || total <= 0 || itemTotal !== total || Number(payment.amount) !== total) {
      return NextResponse.json({ message: "Rincian total pesanan tidak cocok. Hubungi kasir." }, { status: 409 });
    }

    const { data: setting, error: settingError } = await admin
      .from("payment_method_settings")
      .select("enabled")
      .eq("code", "xendit")
      .maybeSingle();
    if (settingError) throw settingError;
    if (!setting?.enabled) return NextResponse.json({ message: "Pembayaran Xendit sedang tidak aktif." }, { status: 409 });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) return NextResponse.json({ message: "NEXT_PUBLIC_APP_URL belum dikonfigurasi." }, { status: 503 });
    if (!process.env.XENDIT_SECRET_KEY) {
      return NextResponse.json({ message: "XENDIT_SECRET_KEY belum dikonfigurasi." }, { status: 503 });
    }
    const appOrigin = new URL(appUrl);
    if (appOrigin.protocol !== "https:") {
      return NextResponse.json({ message: "NEXT_PUBLIC_APP_URL harus menggunakan HTTPS." }, { status: 503 });
    }
    const finish = new URL("/payment/return", appOrigin);
    finish.searchParams.set("order_id", order.id);
    finish.searchParams.set("source", order.source === "cashier" ? "cashier" : "customer");

    if (isCashierPendingOrder) {
      const { error: orderMethodError } = await admin
        .from("orders")
        .update({ payment_method: "xendit" })
        .eq("id", order.id);
      if (orderMethodError) throw orderMethodError;
    }

    const providerOrderId = `DOM-${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    const { data: reservation, error: reservationError } = await admin
      .from("payments")
      .update({
        provider: "xendit",
        provider_order_id: providerOrderId,
        provider_session_id: null,
        provider_status: "creating",
        provider_redirect_url: null,
        payment_method: "xendit",
        payment_status: "pending",
      })
      .eq("id", payment.id)
      .neq("payment_status", "paid")
      .or("provider_order_id.is.null,payment_status.eq.failed")
      .select("id")
      .maybeSingle();
    if (reservationError) throw reservationError;
    if (!reservation) {
      return NextResponse.json({ message: "Sesi pembayaran sedang dibuat. Coba lagi sebentar." }, { status: 409 });
    }

    let session: Awaited<ReturnType<typeof createXenditPaymentSession>>;
    try {
      session = await createXenditPaymentSession({
        referenceId: providerOrderId,
        amount: total,
        orderNumber: order.order_number,
        customerName: order.customer_name || "Pelanggan Dom Social Hub",
        customerReferenceId: providerOrderId.replace(/[^A-Za-z0-9]/g, ""),
        successUrl: finish.toString(),
        cancelUrl: finish.toString(),
      });
    } catch (error) {
      if (error instanceof XenditApiError && error.safeToRetry) {
        await admin
          .from("payments")
          .update({ provider_order_id: null, provider_session_id: null, provider_status: "creation_failed" })
          .eq("id", payment.id)
          .eq("provider_order_id", providerOrderId);
      }
      throw error;
    }

    const { error: saveError } = await admin
      .from("payments")
      .update({
        provider: "xendit",
        provider_order_id: providerOrderId,
        provider_session_id: session.payment_session_id,
        provider_redirect_url: session.payment_link_url,
        provider_status: session.status,
        payment_method: "xendit",
      })
      .eq("id", payment.id)
      .eq("provider_order_id", providerOrderId);

    if (saveError) throw saveError;
    return NextResponse.json({ redirectUrl: session.payment_link_url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Layanan pembayaran belum siap.";
    const isConfigurationError = /belum dikonfigurasi|belum lengkap|harus menggunakan HTTPS/i.test(message);
    console.error("Xendit checkout error:", message);
    return NextResponse.json(
      { message: isConfigurationError ? message : "Layanan pembayaran sedang bermasalah. Coba lagi beberapa saat." },
      { status: isConfigurationError ? 503 : 502 },
    );
  }
}
