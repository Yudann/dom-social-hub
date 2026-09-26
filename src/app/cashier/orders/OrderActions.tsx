"use client";

import { updateOrderStatus } from "@/services/order.service";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function OrderActions({
  id,
  status,
  paymentStatus
}:{
  id:string;
  status:string;
  paymentStatus:string;
}) {
  const router = useRouter();

  async function update(status:string){
    await updateOrderStatus(id,status);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {paymentStatus !== "paid" && (
        <Button
          size="sm"
          onClick={()=>router.push(`/cashier/payment?order=${id}`)}
        >
          Konfirmasi Bayar
        </Button>
      )}

      {status === "pending" && (
        <Button size="sm" onClick={()=>update("processing")}>
          Proses
        </Button>
      )}

      {status === "processing" && (
        <Button size="sm" onClick={()=>update("ready")}>
          Siap Sajikan
        </Button>
      )}

      {status === "ready" && (
        <Button size="sm" onClick={()=>update("completed")}>
          Selesai
        </Button>
      )}
    </div>
  );
}
