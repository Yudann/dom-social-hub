import { Order } from "@/types/order";
import OrderRow from "./OrderRow";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function OrderTable({ orders }: { orders: Order[] }) {
  return (
    <div className="rounded-3xl border bg-white shadow-sm overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Total</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
