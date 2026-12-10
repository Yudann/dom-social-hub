import OperationsBoard from "@/components/operations/OperationsBoard";
import ReceiptCard from "@/components/order/ReceiptCard";
import VerifyPaymentButton from "@/components/admin/VerifyPaymentButton";
import type { Order } from "@/types/order";
const id = "40000000-0000-4000-8000-000000000001";
const mixed: Order = {
  id, order_number: "QA-MIXED", customer_name: "QA Sintetis", source: "cashier",
  status: "pending", payment_status: "paid", payment_method: "cash", pager_number: 77,
  total_amount: 22000, cash_received: 25000, change_amount: 3000, is_test: true,
  created_at: "2030-01-01T17:00:00Z",
  items: [
    { id: "food", order_id: id, product_id: id, product_name: "Makanan snapshot QA", station: "kitchen", quantity: 1, price: 10000, subtotal: 10000 },
    { id: "drink", order_id: id, product_id: id, product_name: "Minuman snapshot QA", variant_name: "Besar", station: "bar", quantity: 1, price: 12000, subtotal: 12000 },
  ],
};
export default async function OperationsFixture({ searchParams }: { searchParams: Promise<{ station?: string; receipt?: string }> }) {
  const params = await searchParams;
  if (params.receipt) return <main className="mx-auto max-w-md p-4"><ReceiptCard order={mixed} /><VerifyPaymentButton orderId={id} /></main>;
  const orders: Order[] = [mixed,
    { ...mixed, id: "unpaid", order_number: "QA-UNPAID", payment_status: "pending" },
    { ...mixed, id: "done", order_number: "QA-COMPLETED", status: "completed" },
    { ...mixed, id: "cancelled", order_number: "QA-CANCELLED", status: "cancelled" },
  ];
  return <OperationsBoard station={params.station === "bar" ? "bar" : "kitchen"} initialOrders={orders} />;
}
