export type OrderStatus = "pending" | "processing" | "ready" | "completed" | "cancelled";
export type OrderSource = "customer" | "cashier";
export type StaffRole = "admin" | "cashier" | "kitchen" | "bar";
export type PaymentMethod = "cash" | "bca_va" | "debit_card" | "qris" | "transfer" | "midtrans" | "pending";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  subtotal: number;
  product?: { name: string; station?: "kitchen" | "bar" | null; category?: { name: string } | null };
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string | null;
  status: OrderStatus;
  source: OrderSource;
  payment_method?: PaymentMethod;
  payment_status?: string;
  table_number?: string | null;
  total_amount: number;
  created_at: string;
  items?: OrderItem[];
  order_items?: OrderItem[];
}

export interface CreateOrderPayload {
  customer_name: string;
  payment_method?: PaymentMethod;
  table_number?: string | null;
  source?: OrderSource;
  items: {
    product_id: string;
    quantity: number;
    price: number;
  }[];
}
