"use client";

import { Button } from "@/components/ui/button";
import { Order } from "@/types/order";
import { deleteOrder } from "@/services/order.service";
import { useRouter } from "next/navigation";

export default function OrderDeleteDialog({ order }: { order: Order }) {
  const router = useRouter();

  async function handleDelete() {
    if (!confirm(`Delete ${order.order_number}?`)) return;

    await deleteOrder(order.id);
    router.refresh();
  }

  return (
    <Button variant="destructive" size="sm" onClick={handleDelete}>
      Delete
    </Button>
  );
}
