import { createHash, timingSafeEqual } from "node:crypto";
export type MidtransStatus = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  signature_key?: string;
  transaction_status: string;
  transaction_id?: string;
  fraud_status?: string;
  currency?: string;
  payment_type?: string;
};
export function verifyMidtransSignature(
  value: MidtransStatus,
  secret: string | undefined,
) {
  if (
    !secret ||
    !value ||
    typeof value.order_id !== "string" ||
    typeof value.status_code !== "string" ||
    typeof value.gross_amount !== "string" ||
    !/^[a-f0-9]{128}$/i.test(value.signature_key ?? "")
  )
    return false;
  const digest = createHash("sha512")
    .update(value.order_id + value.status_code + value.gross_amount + secret)
    .digest();
  return timingSafeEqual(digest, Buffer.from(value.signature_key!, "hex"));
}
export function midtransPaymentStatus(
  value: Pick<MidtransStatus, "transaction_status" | "fraud_status">,
): "paid" | "failed" | "pending" {
  if (
    ["settlement", "capture"].includes(value.transaction_status) &&
    (!value.fraud_status || value.fraud_status === "accept")
  )
    return "paid";
  if (
    ["deny", "cancel", "expire", "failure"].includes(
      value.transaction_status,
    ) ||
    value.fraud_status === "deny"
  )
    return "failed";
  return "pending";
}
export function validGatewayAmount(amount: unknown, expected: number) {
  return (
    typeof amount === "string" &&
    /^\d+(?:\.00)?$/.test(amount) &&
    Number.isSafeInteger(expected) &&
    expected > 0 &&
    Number(amount) === expected
  );
}
