"use client";

import { Button } from "@/components/ui/button";
import { Order } from "@/types/order";
import { deleteOrder } from "@/services/order.service";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function OrderDeleteDialog({ order }: { order: Order }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleDelete() {
    try { await deleteOrder(order.id); router.refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Order gagal dihapus"); }
  }

  return (
    <AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" size="sm">Delete</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Hapus order?</AlertDialogTitle><AlertDialogDescription>{error || `Hapus ${order.order_number}?`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Batalkan</AlertDialogCancel><AlertDialogAction onClick={handleDelete}>Hapus</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  );
}
