import "server-only";
import type { MidtransStatus } from "@/lib/midtrans-status";
import {
  midtransPaymentStatus,
  validGatewayAmount,
} from "@/lib/midtrans-status";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export function midtransConfig() {
  if (
    process.env.MIDTRANS_ENVIRONMENT !== "sandbox" ||
    !process.env.MIDTRANS_SERVER_KEY ||
    !process.env.MIDTRANS_SIGNATURE_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY
  )
    throw new Error("Midtrans sandbox belum dikonfigurasi.");
  return {
    authorization:
      "Basic " +
      Buffer.from(process.env.MIDTRANS_SERVER_KEY + ":").toString("base64"),
  };
}
async function gateway(url: string, body?: unknown) {
  const { authorization } = midtransConfig();
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: authorization,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok)
    throw new Error(
      "Midtrans belum dapat memproses transaksi. Coba periksa status kembali.",
    );
  return response.json();
}
export async function createSnap(
  order: { id: string; total_amount: number; customer_name: string | null },
  providerOrderId: string,
) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) throw new Error("URL aplikasi belum dikonfigurasi.");
  const origin = new URL(appUrl);
  if (origin.protocol !== "https:" && origin.hostname !== "localhost")
    throw new Error("URL aplikasi harus HTTPS.");
  const result = await gateway(
    "https://app.sandbox.midtrans.com/snap/v1/transactions",
    {
      transaction_details: {
        order_id: providerOrderId,
        gross_amount: order.total_amount,
      },
      customer_details: {
        first_name: (order.customer_name || "Pelanggan").slice(0, 50),
      },
      enabled_payments: ["other_qris", "bca_va"],
      callbacks: {
        finish: new URL(
          "/payment/return?order_id=" + order.id,
          origin,
        ).toString(),
      },
      expiry: { unit: "minutes", duration: 60 },
    },
  );
  if (
    typeof result.token !== "string" ||
    typeof result.redirect_url !== "string"
  )
    throw new Error("Respons Snap tidak valid.");
  const target = new URL(result.redirect_url);
  if (target.origin !== "https://app.sandbox.midtrans.com")
    throw new Error("Tujuan pembayaran tidak valid.");
  return {
    token: result.token as string,
    redirectUrl: result.redirect_url as string,
  };
}
export async function currentMidtransStatus(
  providerOrderId: string,
): Promise<MidtransStatus> {
  return gateway(
    "https://api.sandbox.midtrans.com/v2/" +
      encodeURIComponent(providerOrderId) +
      "/status",
  );
}
export async function applyMidtransStatus(current: MidtransStatus) {
  const admin = getSupabaseAdmin();
  const { data: payment, error } = await admin
    .from("payments")
    .select("id,amount,order_id")
    .eq("provider", "midtrans")
    .eq("provider_order_id", current.order_id)
    .maybeSingle();
  if (error) throw error;
  if (!payment) throw new Error("Referensi pembayaran tidak ditemukan.");
  if (
    !validGatewayAmount(current.gross_amount, Number(payment.amount)) ||
    current.currency !== "IDR"
  )
    throw new Error("Nominal atau mata uang tidak cocok.");
  const status = midtransPaymentStatus(current);
  if (status === "paid" && !current.transaction_id)
    throw new Error("Identitas transaksi tidak valid.");
  const { error: applyError } = await admin.rpc("apply_midtrans_status", {
    p_provider_order_id: current.order_id,
    p_amount: Number(current.gross_amount),
    p_status: status,
    p_provider_status: current.transaction_status,
    p_transaction_id: current.transaction_id ?? null,
    p_payment_type: current.payment_type ?? null,
  });
  if (applyError) throw applyError;
}
