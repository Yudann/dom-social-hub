import "server-only";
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
export async function getOrders(
  options: {
    from?: string;
    to?: string;
    source?: string;
    paymentMethod?: string;
    scope?: "operational" | "test" | "all";
    activePaid?: boolean;
  } = {},
) {
  if (!(await getCurrentUser())) throw new Error("Akses staf diperlukan");
  let query = getSupabaseAdmin()
    .from("orders")
    .select(
      "*,payment:payments(requires_review),items:order_items(*,product:products(name,station,category:categories(name)))",
    );
  if (options.from)
    query = query.gte("created_at", options.from + "T00:00:00+07:00");
  if (options.to)
    query = query.lt("created_at", options.to + "T00:00:00+07:00");
  if (options.source) query = query.eq("source", options.source);
  if (options.paymentMethod)
    query = query.eq("payment_method", options.paymentMethod);
  if (options.scope && options.scope !== "all") query = query.eq("is_test", options.scope === "test");
  if (options.activePaid) query = query.eq("payment_status", "paid").in("status", ["pending", "processing", "ready"]);
  const firstPage = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(0, 999);
  if (firstPage.error) throw new Error("Pesanan belum dapat dimuat");
  const data = firstPage.data ?? [];
  for (
    let offset = 1000;
    firstPage.data?.length === 1000 && offset < 10000;
    offset += 1000
  ) {
    const page = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + 999);
    if (page.error) throw new Error("Pesanan belum dapat dimuat");
    data.push(...(page.data ?? []));
    if (!page.data || page.data.length < 1000) break;
  }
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
      return row;
    },
  );
}
