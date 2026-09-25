import { supabase } from "@/lib/supabase";


export async function getDashboardStats() {

  const [
    products,
    orders,
  ] = await Promise.all([

    supabase
      .from("products")
      .select("id"),


    supabase
      .from("orders")
      .select(
        `
        id,
        status,
        total_amount,
        payment_status
        `
      ),

  ]);



  if (products.error) {
    throw new Error(products.error.message);
  }


  if (orders.error) {
    throw new Error(orders.error.message);
  }



  const productData =
    products.data ?? [];


  const orderData =
    orders.data ?? [];




  const revenue =
    orderData.reduce(
      (
        sum,
        order
      ) => {

        const isPaid =
          order.payment_status === "paid"
          ||
          order.status === "completed";


        if (isPaid) {
          return sum + (
            order.total_amount ?? 0
          );
        }


        return sum;

      },
      0
    );





  return {

    totalProducts:
      productData.length,


    totalOrders:
      orderData.length,


    pendingOrders:
      orderData.filter(
        (o) =>
          o.status === "pending"
      ).length,



    revenue,

  };

}