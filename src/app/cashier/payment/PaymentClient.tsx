"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { confirmPayment } from "@/services/order.service";
import { useRouter } from "next/navigation";
import { Banknote, QrCode, CreditCard } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { Order, PaymentMethod } from "@/types/order";
import Notification from "@/components/ui/Notification";

export default function PaymentClient({order}:{order: Order | null}) {
 const [method,setMethod]=useState<PaymentMethod>("cash");
 const [loading,setLoading]=useState(false);
 const [confirmOpen,setConfirmOpen]=useState(false);
 const [error,setError]=useState("");
 const router=useRouter();

 if(!order) return <main className="p-6">Order tidak ditemukan</main>;
 const orderId = order.id;

 async function pay(){
   setLoading(true);
   setError("");
   try {
     await confirmPayment(orderId, method);
     router.push(`/cashier/payment/success/${orderId}`);
   } catch (cause) {
     setError(cause instanceof Error ? cause.message : "Pembayaran gagal dikonfirmasi. Coba lagi.");
     setConfirmOpen(false);
   } finally {
     setLoading(false);
   }
 }

 const methods=[
  ["cash","Tunai",Banknote],
  ["transfer","Transfer",CreditCard],
  ["qris","QRIS",QrCode],
  ] as const satisfies readonly [PaymentMethod, string, typeof Banknote][];

 return (
 <main className="min-h-screen bg-neutral-50 p-5">
  <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow-sm">
   <h1 className="text-2xl font-bold">Pembayaran Kasir</h1>
   <p className="mt-2">Order {order.order_number}</p>
   {error && <div className="mt-4"><Notification type="error" message={error} /></div>}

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
    onClick={()=>setConfirmOpen(true)}
    className="mt-6 h-12 w-full rounded-2xl"
   >
    {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
   </Button>
 </div>
 <Modal open={confirmOpen} title="Konfirmasi Pembayaran" onClose={()=>setConfirmOpen(false)}>
   <div className="space-y-4"><p>Metode Pembayaran: <strong>{methods.find(([value])=>value===method)?.[1]}</strong></p><p>Total: <strong>Rp{order.total_amount.toLocaleString("id-ID")}</strong></p><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmOpen(false)}>Batalkan</Button><Button onClick={pay} disabled={loading}>{loading?"Memproses...":"Konfirmasi"}</Button></div></div>
 </Modal>
 </main>
 );
}
