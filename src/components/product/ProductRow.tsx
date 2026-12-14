"use client";

import { Utensils } from "lucide-react";

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) {
    return (
      <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
        Out of Stock
      </span>
    );
  }

  if (stock <= 10) {
    return (
      <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">
        Low Stock ({stock})
      </span>
    );
  }

  return (
    <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-800">
      Available ({stock})
    </span>
  );
}
import { TableCell, TableRow } from "@/components/ui/table";
import { Product } from "@/types/product";
import ProductDialog from "./ProductDialog";
import ProductDeleteDialog from "./ProductDeleteDialog";
import Image from "next/image";

interface Props {
  product: Product;
}

export default function ProductRow({ product }: Props) {
  return (
    <TableRow>
      <TableCell>
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            width={80}
            height={80}
            unoptimized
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
      <TableCell className="font-semibold">{product.stock}</TableCell>
      <TableCell>
        {product.status === "inactive" ? (
          <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs">
            Nonaktif
          </span>
        ) : (
          <StockBadge stock={product.stock} />
        )}
      </TableCell>

      <TableCell className="text-right space-x-2">
        <ProductDialog product={product} />
        <ProductDeleteDialog product={product} />
      </TableCell>
    </TableRow>
  );
}
