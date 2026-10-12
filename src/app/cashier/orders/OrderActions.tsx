"use client";

import { updateOrderStatus } from "@/services/order.service";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { OrderStatus } from "@/types/order";

export default function OrderActions({
  id,
  status,
  paymentStatus
}:{
  id:string;
  status:OrderStatus;
  paymentStatus?:string;
}) {
  const router = useRouter();

  async function update(status:OrderStatus){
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
