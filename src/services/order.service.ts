import {
  CreateOrderPayload,
  Order,
  OrderStatus,
  PaymentMethod,
} from "@/types/order";

const allowedOrderStatuses: readonly OrderStatus[] = [
  "pending",
  "processing",
  "ready",
  "completed",
  "cancelled",
];

const allowedPaymentMethods: readonly PaymentMethod[] = [
  "cash",
  "bca_va",
  "debit_card",
  "qris",
  "transfer",
];

export async function getCustomerOrders(orderIds: string[]): Promise<Order[]> {
  const ids = Array.from(new Set(orderIds)).slice(0, 50);
  if (!ids.length) return [];
  const response = await fetch("/api/customer/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!response.ok) throw new Error("Riwayat pesanan belum dapat dimuat.");
  return response.json();
}

export async function createOrder(payload: CreateOrderPayload) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json().catch(() => null)) as
    | (Order & { message?: string })
    | null;
  if (!response.ok || !result?.id) {
    const error = new Error(
      result?.message ||
        "Hasil checkout belum dapat dipastikan. Periksa pesanan atau coba kembali dengan data yang sama.",
    );
    error.name =
      response.status >= 400 && response.status < 500
        ? "OrderRejected"
        : "OrderOutcomeUnknown";
    throw error;
  }
  return result;
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  if (!allowedOrderStatuses.includes(status)) {
    throw new Error("Status order tidak valid");
  }

  const response = await fetch(`/api/orders/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const result = (await response.json()) as {
    success?: boolean;
    message?: string;
  };
  if (!response.ok)
    throw new Error(result.message || "Status order gagal diperbarui.");
}

export async function deleteOrder(id: string) {
  const response = await fetch(`/api/orders/${id}`, { method: "DELETE" });
  const result = (await response.json()) as {
    success?: boolean;
    message?: string;
  };
  if (!response.ok) throw new Error(result.message || "Order gagal dihapus.");
}
export async function confirmPayment(
  orderId: string,
  method: PaymentMethod,
  cashReceived?: number,
) {
  if (!allowedPaymentMethods.includes(method)) {
    throw new Error("Metode pembayaran tidak valid");
  }

  const response = await fetch("/api/payments/manual-confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, method, cashReceived }),
  });
  const result = (await response.json()) as {
    success?: boolean;
    message?: string;
  };
  if (!response.ok)
    throw new Error(result.message || "Pembayaran gagal dikonfirmasi.");
  return result;
}
