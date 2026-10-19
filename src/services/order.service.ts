import { supabase } from "@/lib/supabase";
import { CreateOrderPayload, Order, OrderItem, OrderStatus, PaymentMethod } from "@/types/order";
import { assertPaymentMethodEnabled } from "@/services/payment-settings.service";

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

function generateOrderNumber() {
  return `ORD-${Date.now()}-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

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
  await assertPaymentMethodEnabled(payload.payment_method ?? "cash");

  // Phase 1: Stock validation sebelum membuat transaksi
  const productIds = payload.items.map((item) => item.product_id);

  const { data: products, error: stockError } = await supabase
    .from("products")
    .select("id, name, price, stock")
    .in("id", productIds);

  if (stockError) {
    throw new Error(stockError.message);
  }

  const authoritativeItems = payload.items.map((item) => {
    const product = products?.find((p) => p.id === item.product_id);

    if (!product) {
      throw new Error("Produk tidak ditemukan");
    }

    if (product.stock < item.quantity) {
      throw new Error(
        `Stock ${product.name} tidak mencukupi. Tersedia ${product.stock}`
      );
    }

    return {
      ...item,
      price: product.price,
    };
  });

  const total_amount = authoritativeItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      order_number: generateOrderNumber(),
      customer_name: payload.customer_name,
      source: payload.source ?? "customer",
      payment_method: payload.payment_method ?? "cash",
      table_number: payload.table_number ?? null,
      payment_status: "pending",
      total_amount,
      status: "pending",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Keep a payment record for every order so customer and cashier
  // confirmation update the same persisted payment transaction.
  const { error: paymentInsertError } = await supabase
    .from("payments")
    .insert({
      order_id: order.id,
      payment_method: payload.payment_method ?? "cash",
      payment_status: "pending",
      amount: total_amount,
    });

  if (paymentInsertError) {
    // Compensate the order insert when payment persistence is rejected
    // (for example, when the payments RLS migration has not been applied).
    await supabase.from("orders").delete().eq("id", order.id);
    throw new Error(paymentInsertError.message);
  }

  const { error: itemError } = await supabase
    .from("order_items")
    .insert(
      authoritativeItems.map((item) => ({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity,
      }))
    );

  if (itemError) {
    await supabase.from("payments").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    throw new Error(itemError.message);
  }

  // Phase 1: Kurangi stok setelah order berhasil dibuat
  for (const item of authoritativeItems) {
    const product = products?.find((p) => p.id === item.product_id);

    if (!product) continue;

    const { error: updateStockError } = await supabase
      .from("products")
      .update({
        stock: product.stock - item.quantity,
      })
      .eq("id", item.product_id);

    if (updateStockError) {
      throw new Error(updateStockError.message);
    }
  }

  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  if (!allowedOrderStatuses.includes(status)) {
    throw new Error("Status order tidak valid");
  }

  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteOrder(id: string) {
  const { error } = await supabase
    .from("orders")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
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

  const { data: payment, error: paymentError } = await supabase
 .from("payments")
  .update({
    payment_status: "paid",
    payment_method: method,
  })
  .eq("order_id", orderId)
  .select();


if(paymentError){
  throw new Error(paymentError.message);
}

  const { error: orderError } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      payment_method: method,
      status: "processing",
    })
    .eq("id", orderId);

  if (orderError) {
    throw new Error(orderError.message);
  }

  return payment;
}
