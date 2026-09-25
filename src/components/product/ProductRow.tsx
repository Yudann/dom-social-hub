"use client";

import { Utensils } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Product } from "@/types/product";
import ProductDialog from "./ProductDialog";
import ProductDeleteDialog from "./ProductDeleteDialog";

interface Props {
  product: Product;
}

export default function ProductRow({ product }: Props) {
  return (
    <TableRow>
      <TableCell>
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-10 w-10 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
            <Utensils className="h-5 w-5" />
          </div>
        )}
      </TableCell>

      <TableCell className="font-medium">{product.name}</TableCell>
      <TableCell>{product.category?.name}</TableCell>
      <TableCell>Rp{product.price.toLocaleString("id-ID")}</TableCell>
      <TableCell>{product.stock}</TableCell>
      <TableCell>{product.status}</TableCell>

      <TableCell className="text-right space-x-2">
        <ProductDialog product={product} />
        <ProductDeleteDialog product={product} />
      </TableCell>
    </TableRow>
  );
}
