import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { createSnapTransaction, MidtransApiError } from "@/lib/midtrans";

export const runtime = "nodejs";

type OrderItemRow = {
  product_id: string;
  quantity: number;
  price: number;
  subtotal: number;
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
    if (order.payment_method !== "midtrans" && !isCashierPendingOrder) {
      return NextResponse.json({ message: "Metode pesanan ini bukan pembayaran Midtrans." }, { status: 409 });
    }

    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select("id,payment_method,payment_status,amount,provider_order_id,midtrans_snap_token,midtrans_redirect_url")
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
      if (payment.midtrans_redirect_url) return NextResponse.json({ redirectUrl: payment.midtrans_redirect_url });
      return NextResponse.json({ message: "Sesi pembayaran sedang diverifikasi. Coba lagi sebentar." }, { status: 409 });
    }

    const items = (order.order_items ?? []) as unknown as OrderItemRow[];
    const itemTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const total = Number(order.total_amount);
    if (!Number.isSafeInteger(total) || total <= 0 || itemTotal !== total || payment.amount !== total) {
      return NextResponse.json({ message: "Rincian total pesanan tidak cocok. Hubungi kasir." }, { status: 409 });
    }

    const { data: setting, error: settingError } = await admin
      .from("payment_method_settings")
      .select("enabled")
      .eq("code", "midtrans")
      .maybeSingle();
    if (settingError) throw settingError;
    if (!setting?.enabled) return NextResponse.json({ message: "Pembayaran Midtrans sedang tidak aktif." }, { status: 409 });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) {
      return NextResponse.json({ message: "NEXT_PUBLIC_APP_URL belum dikonfigurasi." }, { status: 503 });
    }
    if (!process.env.MIDTRANS_SERVER_KEY) {
      return NextResponse.json({ message: "MIDTRANS_SERVER_KEY belum dikonfigurasi." }, { status: 503 });
    }
    const finish = new URL("/payment/return", appUrl);
    finish.searchParams.set("order_id", order.id);
    finish.searchParams.set("source", order.source === "cashier" ? "cashier" : "customer");

    if (isCashierPendingOrder) {
      const { error: orderMethodError } = await admin
        .from("orders")
        .update({ payment_method: "midtrans" })
        .eq("id", order.id);
      if (orderMethodError) throw orderMethodError;
    }

    const providerOrderId = `DOM-${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    const { data: reservation, error: reservationError } = await admin
      .from("payments")
      .update({
        provider: "midtrans",
        provider_order_id: providerOrderId,
        provider_status: "creating",
        midtrans_snap_token: null,
        midtrans_redirect_url: null,
        payment_method: "midtrans",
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

    let snap: Awaited<ReturnType<typeof createSnapTransaction>>;
    try {
      snap = await createSnapTransaction({
        orderId: providerOrderId,
        amount: total,
        customerName: order.customer_name || "Pelanggan Dom Social Hub",
        finishUrl: finish.toString(),
        items: items.map((item) => {
          const product = Array.isArray(item.product) ? item.product[0] : item.product;
          return {
            id: item.product_id,
            price: item.price,
            quantity: item.quantity,
            name: (product?.name || "Menu Dom Social Hub").slice(0, 50),
          };
        }),
      });
    } catch (error) {
      if (error instanceof MidtransApiError && error.safeToRetry) {
        await admin
          .from("payments")
          .update({ provider_order_id: null, provider_status: "creation_failed" })
          .eq("id", payment.id)
          .eq("provider_order_id", providerOrderId);
      }
      throw error;
    }

    const { error: saveError } = await admin
      .from("payments")
      .update({
        provider: "midtrans",
        provider_order_id: providerOrderId,
        midtrans_snap_token: snap.token,
        midtrans_redirect_url: snap.redirectUrl,
        provider_status: "created",
        payment_method: "midtrans",
      })
      .eq("id", payment.id);

    if (saveError) throw saveError;
    return NextResponse.json({ redirectUrl: snap.redirectUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Layanan pembayaran belum siap.";
    const isConfigurationError = /belum dikonfigurasi|belum lengkap/i.test(message);
    console.error("Midtrans checkout error:", message);
    return NextResponse.json(
      { message: isConfigurationError ? message : "Layanan pembayaran sedang bermasalah. Coba lagi beberapa saat." },
      { status: isConfigurationError ? 503 : 502 },
    );
  }
}
