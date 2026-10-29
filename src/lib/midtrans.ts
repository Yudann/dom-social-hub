import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

type SnapItem = { id: string; price: number; quantity: number; name: string };

type SnapTransactionInput = {
  orderId: string;
  amount: number;
  customerName: string;
  items: SnapItem[];
  finishUrl: string;
};

export class MidtransApiError extends Error {
  constructor(message: string, readonly safeToRetry: boolean) {
    super(message);
    this.name = "MidtransApiError";
  }
}

function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi.");

  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return {
    serverKey,
    isProduction,
    snapUrl: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    statusUrl: isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2",
  };
}

function authorization(serverKey: string) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`;
}

export async function createSnapTransaction(input: SnapTransactionInput) {
  const config = getMidtransConfig();
  const response = await fetch(config.snapUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authorization(config.serverKey),
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: input.orderId,
        gross_amount: input.amount,
      },
      item_details: input.items,
      customer_details: { first_name: input.customerName },
      credit_card: { secure: true },
      callbacks: { finish: input.finishUrl },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });

  const result = (await response.json().catch(() => null)) as
    | { token?: string; redirect_url?: string; error_messages?: string[] }
    | null;

  if (!response.ok || !result?.token || !result.redirect_url) {
    throw new MidtransApiError(
      "Midtrans belum dapat membuat sesi pembayaran. Coba lagi.",
      response.status >= 400 && response.status < 500,
    );
  }

  return {
    token: result.token,
    redirectUrl: result.redirect_url,
    isProduction: config.isProduction,
  };
}

export type MidtransNotification = {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
};

export function verifyMidtransSignature(notification: MidtransNotification) {
  const { serverKey } = getMidtransConfig();
  if (
    !notification.order_id ||
    !notification.status_code ||
    !notification.gross_amount ||
    !notification.signature_key ||
    !/^[\da-f]{128}$/i.test(notification.signature_key)
  ) {
    return false;
  }

  const expected = createHash("sha512")
    .update(
      `${notification.order_id}${notification.status_code}${notification.gross_amount}${serverKey}`,
    )
    .digest();

  let received: Buffer;
  try {
    received = Buffer.from(notification.signature_key, "hex");
  } catch {
    return false;
  }

  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function getMidtransTransactionStatus(orderId: string) {
  const config = getMidtransConfig();
  const response = await fetch(
    `${config.statusUrl}/${encodeURIComponent(orderId)}/status`,
    {
      headers: {
        Accept: "application/json",
        Authorization: authorization(config.serverKey),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    },
  );

  if (!response.ok) throw new Error("Status transaksi Midtrans belum dapat diverifikasi.");
  return (await response.json()) as {
    order_id: string;
    transaction_id?: string;
    transaction_status: string;
    payment_type?: string;
    fraud_status?: string;
    status_code: string;
    gross_amount: string;
  };
}
