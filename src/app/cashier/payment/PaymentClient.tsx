"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmPayment } from "@/services/order.service";
import { useRouter } from "next/navigation";
import { Banknote, QrCode, CreditCard } from "lucide-react";

export default function PaymentClient({order}:{order:any}) {
 const [method,setMethod]=useState("cash");
 const [loading,setLoading]=useState(false);
 const router=useRouter();

 if(!order) return <main className="p-6">Order tidak ditemukan</main>;

 async function pay(){
   setLoading(true);
   await confirmPayment(order.id, method);
   router.push(`/cashier/payment/success/${order.id}`);
 }

 const methods=[
  ["cash","Tunai",Banknote],
  ["transfer","Transfer",CreditCard],
  ["qris","QRIS",QrCode],
 ] as const;

 return (
 <main className="min-h-screen bg-neutral-50 p-5">
  <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm">
   <h1 className="text-2xl font-bold">Pembayaran Kasir</h1>
   <p className="mt-2">Order {order.order_number}</p>

   <div className="mt-4 rounded-2xl bg-neutral-100 p-4">
    <p className="font-semibold">Total</p>
    <p className="text-2xl font-bold">Rp{order.total_amount.toLocaleString("id-ID")}</p>
   </div>

   <div className="mt-6 grid grid-cols-3 gap-3">
    {methods.map(([value,label,Icon])=>(
      <button
       key={value}
       onClick={()=>setMethod(value)}
       className={`rounded-2xl border p-4 ${method===value?"bg-black text-white":""}`}
      >
        <Icon className="mx-auto mb-2 size-5"/>
        {label}
      </button>
    ))}
   </div>

   <div className="mt-6 rounded-2xl bg-neutral-100 p-4">
    {method==="cash" && "Terima pembayaran tunai dari pelanggan."}
    {method==="transfer" && "Konfirmasi transfer pelanggan."}
    {method==="qris" && "Tampilkan QRIS dan konfirmasi setelah pembayaran."}
   </div>

   <Button
    disabled={loading}
    onClick={pay}
    className="mt-6 h-12 w-full rounded-2xl"
   >
    {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
   </Button>
  </div>
 </main>
 );
}
