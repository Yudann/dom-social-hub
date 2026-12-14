import { readListPage } from "@/lib/read-list-page";
import "server-only";
import type { Order } from "@/types/order";
import { listSearch } from "@/lib/list-navigation";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { canReadCustomerOrder, OrderNotFoundError } from "@/lib/order-access";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const DEVICE_COOKIE = "dom-order-device";
export async function deviceIdentity(create = false) {
  const store = await cookies();
  let token = store.get(DEVICE_COOKIE)?.value;
  if ((!token || !/^[a-f0-9]{64}$/.test(token)) && create) {
    token = randomBytes(32).toString("hex");
    store.set(DEVICE_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return token && /^[a-f0-9]{64}$/.test(token)
    ? createHash("sha256").update(token).digest("hex")
    : null;
}
const selection =
  "*,order_items(*,product:products(name,station,category:categories(name)))";
export async function getOrderById(id: string) {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    throw new OrderNotFoundError();
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .select(selection)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Pesanan belum dapat dimuat");
  if (!data) throw new OrderNotFoundError();
  if (
    !canReadCustomerOrder(
      data,
      await deviceIdentity(),
      Boolean(await getCurrentUser()),
    )
  )
    throw new OrderNotFoundError();
  const {
    customer_device_hash: _privateHash,
    request_key: _requestKey,
    request_fingerprint: _fingerprint,
    ...safe
  } = data;
  void _privateHash;
  void _requestKey;
  void _fingerprint;
  const payment = await getSupabaseAdmin()
    .from("payments")
    .select("cash_received,requires_review,paid_at")
    .eq("order_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return {
    ...safe,
    cash_received: payment.data?.cash_received ?? null,
    change_amount:
      payment.data?.cash_received != null
        ? Number(payment.data.cash_received) - Number(safe.total_amount)
        : null,
    requires_review: payment.data?.requires_review ?? false,
  };
}
type OrderFilters = {
  from?: string;
  to?: string;
  source?: string;
  paymentMethod?: string;
  scope?: "operational" | "test" | "all";
  activePaid?: boolean;
  search?: string;
  status?: string;
  paymentStatus?: string;
};
function orderQuery(options: OrderFilters) {
  let query = getSupabaseAdmin()
    .from("orders")
    .select(
      "*,payment:payments(requires_review),items:order_items(*,product:products(name,station,category:categories(name)))",
      { count: "exact" },
    );
  if (options.from)
    query = query.gte("created_at", options.from + "T00:00:00+07:00");
  if (options.to)
    query = query.lt("created_at", options.to + "T00:00:00+07:00");
  if (options.source) query = query.eq("source", options.source);
  if (options.paymentMethod)
    query = query.eq("payment_method", options.paymentMethod);
  if (options.scope && options.scope !== "all")
    query = query.eq("is_test", options.scope === "test");
  if (options.activePaid)
    query = query
      .eq("payment_status", "paid")
      .in("status", ["pending", "processing", "ready"]);
  if (options.status) query = query.eq("status", options.status);
  if (options.paymentStatus)
    query = query.eq("payment_status", options.paymentStatus);
  const q = listSearch(options.search);
  if (q)
    query = query.or(
      `order_number.ilike.%${q}%,customer_name.ilike.%${q}%,table_number.ilike.%${q}%`,
    );
  return query;
}
function safeOrders(data: Record<string, unknown>[]) {
  return data.map(
    ({
      customer_device_hash: hash,
      request_key: key,
      request_fingerprint: fingerprint,
      ...row
    }) => {
      void hash;
      void key;
      void fingerprint;
      return row as unknown as Order;
    },
  );
}
export async function getOrdersPage(options: OrderFilters, page: number) {
  if (!(await getCurrentUser())) throw new Error("Akses staf diperlukan");
  const { data, error, count } = await readListPage(
    (from, to) =>
      orderQuery(options)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to),
    page,
  );
  if (error) throw new Error("Pesanan belum dapat dimuat");
  return { orders: safeOrders(data ?? []), total: count ?? 0 };
}
// Boards request only active paid orders. Keyset traversal avoids a fixed 10,000-row ceiling.
export async function getOrders(options: OrderFilters = {}) {
  if (!(await getCurrentUser())) throw new Error("Akses staf diperlukan");
  const rows: Record<string, unknown>[] = [];
  let cursor: { created_at: string; id: string } | undefined;
  for (;;) {
    let query = orderQuery(options);
    if (cursor)
      query = query.or(
        `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
      );
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(500);
    if (error) throw new Error("Pesanan belum dapat dimuat");
    rows.push(...(data ?? []));
    if (!data || data.length < 500) break;
    cursor = {
      created_at: data[data.length - 1].created_at,
      id: data[data.length - 1].id,
    };
  }
  return safeOrders(rows);
}
