import { NextResponse } from "next/server";
import {
  getMidtransTransactionStatus,
  verifyMidtransSignature,
  type MidtransNotification,
} from "@/lib/midtrans";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

function mapPaymentStatus(status: string, fraudStatus?: string) {
  if (status === "settlement") return "paid";
  if (status === "capture") {
    if (fraudStatus === "accept") return "paid";
    if (fraudStatus === "deny") return "failed";
    return "pending";
  }
  if (status === "pending") return "pending";
  if (["deny", "expire", "cancel", "failure"].includes(status)) return "failed";
  return null;
}

export async function POST(request: Request) {
  let notification: MidtransNotification;
  try {
    notification = (await request.json()) as MidtransNotification;
  } catch {
    return NextResponse.json({ message: "Payload notifikasi tidak valid." }, { status: 400 });
  }

  try {
    if (!verifyMidtransSignature(notification)) {
      return NextResponse.json({ message: "Signature tidak valid." }, { status: 401 });
    }

    const current = await getMidtransTransactionStatus(notification.order_id!);
    if (current.order_id !== notification.order_id) {
      return NextResponse.json({ message: "Referensi transaksi tidak cocok." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: payment, error: paymentError } = await admin
      .from("payments")
      .select("id,order_id,payment_status,provider_order_id")
      .eq("provider_order_id", current.order_id)
      .maybeSingle();
    if (paymentError) throw paymentError;
    if (!payment || !payment.order_id) {
      return NextResponse.json({ message: "Referensi pembayaran tidak ditemukan." }, { status: 404 });
    }

    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("id,total_amount,payment_status,status,payment_method")
      .eq("id", payment.order_id)
      .maybeSingle();
    if (orderError) throw orderError;
    if (!order || order.payment_method !== "midtrans") {
      return NextResponse.json({ message: "Pesanan Midtrans tidak ditemukan." }, { status: 404 });
    }

    const grossAmount = Number(current.gross_amount);
    if (!Number.isFinite(grossAmount) || grossAmount !== Number(order.total_amount)) {
      return NextResponse.json({ message: "Nominal transaksi tidak cocok." }, { status: 400 });
    }

    const nextStatus = mapPaymentStatus(current.transaction_status, current.fraud_status);
    if (!nextStatus) return NextResponse.json({ received: true, ignored: true });
    if (nextStatus === "paid" && current.status_code !== "200") {
      return NextResponse.json({ message: "Status sukses belum terverifikasi." }, { status: 400 });
    }
    const { error: applyError } = await admin.rpc("apply_midtrans_payment_status", {
      p_provider_order_id: current.order_id,
      p_payment_status: nextStatus,
      p_provider_status: current.transaction_status,
      p_transaction_id: current.transaction_id ?? null,
      p_payment_type: current.payment_type ?? null,
    });
    if (applyError) throw applyError;

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Midtrans notification error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Notifikasi belum dapat diproses." }, { status: 503 });
  }
}
