"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";

import { Product } from "@/types/product";

import { setProductActiveService } from "@/services/product.service";

import { useRouter } from "next/navigation";
import Notification from "@/components/ui/Notification";

export default function ProductDeleteDialog({ product }: { product: Product }) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const reactivating = product.status === "inactive";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    try {
      setLoading(true);

      await setProductActiveService(product.id, reactivating);
      setOpen(false);

      router.refresh();
    } catch (error) {
      console.error(error);

      setError(error instanceof Error ? error.message : "Produk gagal dihapus");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        {reactivating ? "Aktifkan" : "Nonaktifkan"}
      </AlertDialogTrigger>

      <AlertDialogContent>
        {error && <Notification type="error" message={error} />}
        <AlertDialogHeader>
          <AlertDialogTitle>
            {reactivating ? "Aktifkan menu?" : "Nonaktifkan menu?"}
          </AlertDialogTitle>

          <AlertDialogDescription>
            {reactivating ? "Tampilkan kembali" : "Sembunyikan"}{" "}
            <strong>{product.name}</strong> pada menu pelanggan. Saldo stok dan
            riwayat transaksi tetap dipertahankan.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Batal</AlertDialogCancel>

          <Button type="button" onClick={handleDelete} disabled={loading}>
            {loading ? "Menyimpan…" : reactivating ? "Aktifkan" : "Nonaktifkan"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
