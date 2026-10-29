import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getXenditPaymentSession, verifyXenditCallbackToken } from "@/lib/xendit";

export const runtime = "nodejs";

type XenditSessionWebhook = {
  event?: string;
  data?: {
    id?: string;
    payment_session_id?: string;
    session_type?: string;
    reference_id?: string;
    status?: string;
    amount?: number;
    currency?: string;
    payment_id?: string | null;
  };
};

export async function POST(request: Request) {
  if (!verifyXenditCallbackToken(request.headers.get("x-callback-token"))) {
    return NextResponse.json({ message: "Token webhook tidak valid." }, { status: 401 });
  }

  let notification: XenditSessionWebhook;
  try {
    const value: unknown = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid payload");
    notification = value as XenditSessionWebhook;
  } catch {
    return NextResponse.json({ message: "Payload notifikasi tidak valid." }, { status: 400 });
  }

  const event = notification.event;
  const hintedSession = notification.data;
  const sessionId = hintedSession?.payment_session_id ?? hintedSession?.id;
  if (!event || !hintedSession || !sessionId) {
    return NextResponse.json({ message: "Data notifikasi belum lengkap." }, { status: 400 });
  }
  if (event !== "payment_session.completed" && event !== "payment_session.expired") {
    return NextResponse.json({ received: true, ignored: true });
  }
  // Xendit's dashboard test sample uses a SAVE session and a legacy `id` field.
  // This app only creates PAY sessions for orders, so acknowledge but ignore it.
  if (hintedSession.session_type && hintedSession.session_type !== "PAY") {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    const current = await getXenditPaymentSession(sessionId);
    if (current.payment_session_id !== sessionId) {
      return NextResponse.json({ message: "Referensi sesi pembayaran tidak cocok." }, { status: 400 });
    }

    const amount = Number(current.amount);
    if (
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      current.currency !== "IDR" ||
      current.reference_id !== hintedSession.reference_id ||
      amount !== Number(hintedSession.amount) ||
      current.status !== hintedSession.status
    ) {
      return NextResponse.json({ message: "Data sesi pembayaran tidak cocok." }, { status: 400 });
    }

    const nextStatus = current.status === "COMPLETED" && current.payment_id
      ? "paid"
      : current.status === "EXPIRED" || current.status === "CANCELED"
        ? "failed"
        : "pending";

    const admin = getSupabaseAdmin();
    const { data: payment, error: lookupError } = await admin
      .from("payments")
      .select("id")
      .eq("provider", "xendit")
      .eq("provider_order_id", current.reference_id)
      .eq("provider_session_id", current.payment_session_id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!payment) return NextResponse.json({ received: true, ignored: true });

    const { error: applyError } = await admin.rpc("apply_xendit_payment_status", {
      p_provider_order_id: current.reference_id,
      p_provider_session_id: current.payment_session_id,
      p_payment_status: nextStatus,
      p_provider_status: current.status,
      p_transaction_id: current.payment_id ?? null,
      p_payment_type: null,
      p_gateway_amount: amount,
      p_currency: current.currency,
    });
    if (applyError) throw applyError;

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Xendit notification error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Notifikasi belum dapat diproses." }, { status: 503 });
  }
}
