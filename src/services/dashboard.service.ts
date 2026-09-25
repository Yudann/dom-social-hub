import { supabase } from "@/lib/supabase";


export async function getDashboardStats(){

  const [
    products,
    orders,
    payments
  ] = await Promise.all([

    supabase
      .from("products")
      .select("id"),

    supabase
      .from("orders")
      .select("id,status"),

    supabase
      .from("payments")
      .select("amount,payment_status")

  ]);


  if(products.error){
    throw new Error(products.error.message);
  }


  if(orders.error){
    throw new Error(orders.error.message);
  }


  if(payments.error){
    throw new Error(payments.error.message);
  }


  const orderData = orders.data ?? [];
  const paymentData = payments.data ?? [];


  return {

    totalProducts:
      products.data?.length ?? 0,


    totalOrders:
      orderData.length,


    pendingOrders:
      orderData.filter(
        (o)=>o.status==="pending"
      ).length,


    revenue:
      paymentData
      .filter(
        (p)=>p.payment_status==="paid"
      )
      .reduce(
        (sum,p)=>sum+p.amount,
        0
      )

  };

}