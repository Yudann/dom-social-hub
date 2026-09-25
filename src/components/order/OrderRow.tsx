import { TableCell, TableRow } from "@/components/ui/table";
import { Order } from "@/types/order";
import OrderDeleteDialog from "./OrderDeleteDialog";

export default function OrderRow({ order }: { order: Order }) {
  return (
    <TableRow>
      <TableCell className="font-medium">{order.order_number}</TableCell>
      <TableCell>{order.customer_name || "-"}</TableCell>
      <TableCell className="capitalize">{order.status}</TableCell>
      <TableCell>Rp{order.total_amount.toLocaleString("id-ID")}</TableCell>
      <TableCell className="text-right">
        <OrderDeleteDialog order={order} />
      </TableCell>
    </TableRow>
  );
}
