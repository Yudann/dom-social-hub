export type OrderStatus = "pending" | "processing" | "ready" | "completed" | "cancelled";
export type OrderSource = "customer" | "cashier";
export type PaymentMethod = "cash" | "bca_va" | "debit_card" | "qris";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  subtotal: number;
  product?: { name: string };
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string | null;
  table_number?: string | null;
  status: OrderStatus;
  source: OrderSource;
  payment_method?: PaymentMethod;
  payment_status?: string;
  total_amount: number;
  created_at: string;
  items?: OrderItem[];
}

export interface CreateOrderPayload {
  customer_name: string;
  table_number?: string;
  payment_method?: PaymentMethod;
  source?: OrderSource;
  items: {
    product_id: string;
    quantity: number;
    price: number;
  }[];
}
