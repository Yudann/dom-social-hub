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
  const total_amount = payload.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      order_number: generateOrderNumber(),
      customer_name: payload.customer_name,
      table_number: payload.table_number ?? null,
      source: payload.source ?? "customer",
      payment_method: payload.payment_method ?? "cash",
      payment_status: "pending",
      total_amount,
      status: "pending",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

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

  if (itemError) throw new Error(itemError.message);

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

export async function getOrderById(id:string){

 console.log("SERVICE ORDER ID:", id);


 if(!id){
   throw new Error("Order ID is required");
 }


 const {data,error}=await supabase
 .from("orders")
 .select(`
 *,
 order_items(
   *,
   product:products(
     name,
     image_url
   )
 )
 `)
 .eq("id",id)
 .single();


 if(error){
   throw new Error(error.message);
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
  })
  .eq("order_id", orderId);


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
