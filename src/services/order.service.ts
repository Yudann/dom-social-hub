import { supabase } from "@/lib/supabase";
import { CreateOrderPayload, Order, OrderItem, OrderStatus, PaymentMethod } from "@/types/order";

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

export async function getOrders(options: { from?: string; to?: string; source?: string; paymentMethod?: string } = {}) {
  let query = supabase
    .from("orders")
    .select(`
      *,
      items:order_items(
        *,
        product:products(name, station, category:categories(name))
      )
    `);

  // Date inputs represent the cafe's local operating day (WIB), not UTC.
  if (options.from) query = query.gte("created_at", `${options.from}T00:00:00+07:00`);
  if (options.to) query = query.lt("created_at", `${options.to}T00:00:00+07:00`);
  if (options.source) query = query.eq("source", options.source);
  if (options.paymentMethod) query = query.eq("payment_method", options.paymentMethod);

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}

export async function getCustomerOrders(orderIds: string[]): Promise<Order[]> {
  const validIds = Array.from(new Set(orderIds.filter((id) =>
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id),
  ))).slice(0, 50);

  if (!validIds.length) return [];

  const { data, error } = await supabase
    .from("orders")
    .select(`
      id,
      order_number,
      customer_name,
      status,
      source,
      payment_method,
      payment_status,
      table_number,
      total_amount,
      created_at,
      order_items(
        id,
        order_id,
        product_id,
        quantity,
        price,
        subtotal,
        product:products(name)
      )
    `)
    .in("id", validIds)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  type ProductSummary = NonNullable<OrderItem["product"]>;
  type CustomerOrderRow = Omit<Order, "order_items"> & {
    order_items?: Array<Omit<OrderItem, "product"> & {
      product?: ProductSummary | ProductSummary[] | null;
    }>;
  };

  return ((data ?? []) as unknown as CustomerOrderRow[]).map(({ order_items, ...order }) => ({
    ...order,
    order_items: order_items?.map((item) => ({
      ...item,
      product: Array.isArray(item.product) ? item.product[0] : item.product ?? undefined,
    })),
  }));
}

export async function createOrder(payload: CreateOrderPayload) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as (Order & { message?: string });
  if (!response.ok) throw new Error(result.message || "Order belum dapat dibuat.");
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
  const result = (await response.json()) as { success?: boolean; message?: string };
  if (!response.ok) throw new Error(result.message || "Status order gagal diperbarui.");
}

export async function deleteOrder(id: string) {
  const response = await fetch(`/api/orders/${id}`, { method: "DELETE" });
  const result = (await response.json()) as { success?: boolean; message?: string };
  if (!response.ok) throw new Error(result.message || "Order gagal dihapus.");
}
export async function getOrderById(id: string) {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items(
        id,
        quantity,
        price,
        subtotal,
        product_id,
        product:products(name, station, category:categories(name))
      )
    `)
    .eq("id", id)
    .maybeSingle();


  if (error) {
    throw new Error(error.message);
  }


  if(!data){
    throw new Error("Order tidak ditemukan");
  }


  return data;
}


export async function confirmPayment(
  orderId: string,
  method: PaymentMethod
) {
  if (!allowedPaymentMethods.includes(method)) {
    throw new Error("Metode pembayaran tidak valid");
  }

  const response = await fetch("/api/payments/manual-confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, method }),
  });
  const result = (await response.json()) as { success?: boolean; message?: string };
  if (!response.ok) throw new Error(result.message || "Pembayaran gagal dikonfirmasi.");
  return result;
}
