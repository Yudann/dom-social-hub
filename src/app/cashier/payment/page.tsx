import { getOrders } from "@/services/order.service";

export default async function Page(){
 const orders = await getOrders();

 return (
  <main className="min-h-screen bg-neutral-50 p-5">
   <div className="mx-auto max-w-5xl">
    <h1 className="text-3xl font-bold">Konfirmasi Pembayaran</h1>

    <div className="mt-6 space-y-4">
    {orders?.filter((o:any)=>o.payment_status !== "paid").map((o:any)=>(
      <div key={o.id} className="rounded-3xl bg-white p-5 shadow-sm">
        <p className="font-bold">{o.order_number}</p>
        <p className="text-sm text-muted-foreground">
          {o.payment_method} • Rp{o.total_amount.toLocaleString("id-ID")}
        </p>

        <button className="mt-4 rounded-xl bg-black px-4 py-2 text-white">
          Terima Pembayaran
        </button>
      </div>
    ))}
    </div>
   </div>
  </main>
 )
}
