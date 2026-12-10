export type OrderStatus =
  | "pending"
  | "processing"
  | "ready"
  | "completed"
  | "cancelled";
export type OrderSource = "customer" | "cashier";
export type StaffRole = "admin" | "cashier" | "kitchen" | "bar";
export type PaymentMethod =
  | "cash"
  | "bca_va"
  | "debit_card"
  | "qris"
  | "transfer"
  | "xendit"
  | "midtrans"
  | "pending";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  product_name?: string;
  station?: "kitchen" | "bar" | null;
  variant_name?: string | null;
  variant_id?: string | null;
  subtotal: number;
  product?: {
    name: string;
    station?: "kitchen" | "bar" | null;
    category?: { name: string } | null;
  };
}

export interface Order {
  is_test?: boolean;
  id: string;
  order_number: string;
  customer_name: string | null;
  status: OrderStatus;
  source: OrderSource;
  payment_method?: PaymentMethod;
  payment_status?: string;
  table_number?: string | null;
  pager_number?: number | null;
  total_amount: number;
  cash_received?: number | null;
  change_amount?: number | null;
  requires_review?: boolean;
  created_at: string;
  items?: OrderItem[];
  order_items?: OrderItem[];
}

export interface CreateOrderPayload {
  request_key?: string;
  customer_name: string;
  payment_method?: PaymentMethod;
  table_number?: string | null;
  pager_number?: number | null;
  source?: OrderSource;
  items: {
    product_id: string;
    variant_id?: string | null;
    quantity: number;
    price: number;
  }[];
}
