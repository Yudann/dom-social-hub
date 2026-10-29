import "server-only";

import { timingSafeEqual } from "node:crypto";

type CreatePaymentSessionInput = {
  referenceId: string;
  amount: number;
  orderNumber: string;
  customerName: string;
  customerReferenceId: string;
  successUrl: string;
  cancelUrl: string;
};

export class XenditApiError extends Error {
  constructor(message: string, readonly safeToRetry: boolean) {
    super(message);
    this.name = "XenditApiError";
  }
}

function getXenditConfig() {
  const secretKey = process.env.XENDIT_SECRET_KEY;
  if (!secretKey) throw new Error("XENDIT_SECRET_KEY belum dikonfigurasi.");
  return { secretKey, baseUrl: "https://api.xendit.co" };
}

function authorization(secretKey: string) {
  return `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;
}

function safeGivenName(value: string) {
  const normalized = value.normalize("NFKD").replace(/[^A-Za-z0-9 ]/g, " ").trim();
  return (normalized || "Pelanggan").slice(0, 80);
}

export type XenditPaymentSession = {
  payment_session_id: string;
  reference_id: string;
  status: "ACTIVE" | "COMPLETED" | "EXPIRED" | "CANCELED";
  amount: number;
  currency: string;
  payment_link_url: string | null;
  payment_id?: string | null;
};

export async function createXenditPaymentSession(input: CreatePaymentSessionInput) {
  const { secretKey, baseUrl } = getXenditConfig();
  const response = await fetch(`${baseUrl}/sessions`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authorization(secretKey),
    },
    body: JSON.stringify({
      reference_id: input.referenceId,
      session_type: "PAY",
      mode: "PAYMENT_LINK",
      capture_method: "AUTOMATIC",
      amount: input.amount,
      currency: "IDR",
      country: "ID",
      locale: "id",
      customer: {
        reference_id: input.customerReferenceId,
        type: "INDIVIDUAL",
        individual_detail: { given_names: safeGivenName(input.customerName) },
      },
      description: `Pembayaran order ${input.orderNumber}`,
      success_return_url: input.successUrl,
      cancel_return_url: input.cancelUrl,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  const result = (await response.json().catch(() => null)) as XenditPaymentSession | null;
  if (
    !response.ok ||
    !result?.payment_session_id ||
    result.reference_id !== input.referenceId ||
    !result.payment_link_url
  ) {
    throw new XenditApiError(
      "Xendit belum dapat membuat sesi pembayaran. Coba lagi.",
      response.status >= 400 && response.status < 500 && response.status !== 409,
    );
  }

  return result;
}

export async function getXenditPaymentSession(sessionId: string) {
  const { secretKey, baseUrl } = getXenditConfig();
  const response = await fetch(`${baseUrl}/sessions/${encodeURIComponent(sessionId)}`, {
    headers: {
      Accept: "application/json",
      Authorization: authorization(secretKey),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) throw new Error("Status pembayaran Xendit belum dapat diverifikasi.");
  return (await response.json()) as XenditPaymentSession;
}

export function verifyXenditCallbackToken(receivedToken: string | null) {
  const expectedToken = process.env.XENDIT_WEBHOOK_TOKEN;
  if (!expectedToken || !receivedToken) return false;
  const expected = Buffer.from(expectedToken, "utf8");
  const received = Buffer.from(receivedToken, "utf8");
  return expected.length === received.length && timingSafeEqual(expected, received);
}
