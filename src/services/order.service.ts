import { supabase } from "@/lib/supabase";
import { CreateOrderPayload } from "@/types/order";

function generateOrderNumber() {
  return `ORD-${Date.now()}`;
}

export async function getOrders() {
  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      items:order_items(
        *,
        product:products(name)
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return data;
}

export async function createOrder(payload: CreateOrderPayload) {
  // Phase 1: Stock validation sebelum membuat transaksi
  const productIds = payload.items.map((item) => item.product_id);

  const { data: products, error: stockError } = await supabase
    .from("products")
    .select("id, name, stock")
    .in("id", productIds);

  if (stockError) {
    throw new Error(stockError.message);
  }

  for (const item of payload.items) {
    const product = products?.find((p) => p.id === item.product_id);

    if (!product) {
      throw new Error("Produk tidak ditemukan");
    }

    if (product.stock < item.quantity) {
      throw new Error(
        `Stock ${product.name} tidak mencukupi. Tersedia ${product.stock}`
      );
    }
  }

  const total_amount = payload.items.reduce(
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
      payload.items.map((item) => ({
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
  for (const item of payload.items) {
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

export async function updateOrderStatus(id: string, status: string) {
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

  console.log("SERVICE ORDER ID:", id);


  const { data, error } = await supabase
    .from("orders")
    .select(`
      *,
      order_items(
        id,
        quantity,
        price,
        subtotal,
        product_id
      )
    `)
    .eq("id", id)
    .maybeSingle();


  if(error){
    console.error("GET ORDER ERROR:", error);
    throw new Error(error.message);
  }


  if(!data){
    throw new Error("Order tidak ditemukan");
  }


  return data;
}


export async function confirmPayment(
  orderId: string,
  method: string
) {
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
