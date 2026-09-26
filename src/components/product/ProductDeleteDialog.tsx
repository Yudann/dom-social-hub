"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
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

import { deleteProductService } from "@/services/product.service";

import { useRouter } from "next/navigation";
import Notification from "@/components/ui/Notification";

export default function ProductDeleteDialog({ product }: { product: Product }) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    try {
      setLoading(true);

      await deleteProductService(product.id);

      router.refresh();
    } catch (error) {
      console.error(error);

      setError(error instanceof Error ? error.message : "Produk gagal dihapus");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Delete
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        {error && <Notification type="error" message={error} />}
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Product?</AlertDialogTitle>

          <AlertDialogDescription>
            Are you sure you want to delete <strong>{product.name}</strong>
            ?
            <br />
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>

          <AlertDialogAction onClick={handleDelete} disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
