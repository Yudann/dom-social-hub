import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { CreateOrderPayload } from "@/types/order";

const uuidPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const paymentMethods = ["cash", "transfer", "qris", "xendit", "pending"] as const;

export async function POST(request: Request) {
  let rawPayload: unknown;
  try {
    rawPayload = await request.json();
  } catch {
    return NextResponse.json({ message: "Data pesanan tidak valid." }, { status: 400 });
  }
  if (!rawPayload || typeof rawPayload !== "object" || Array.isArray(rawPayload)) {
    return NextResponse.json({ message: "Data pesanan tidak valid." }, { status: 400 });
  }
  const payload = rawPayload as Partial<CreateOrderPayload>;

  const user = await getCurrentUser();
  const source = payload.source ?? "customer";
  const method = payload.payment_method ?? "cash";
  const items = payload.items;
  const isAdminDraft = source === "cashier" && user?.role === "admin" && method === "pending" && Array.isArray(items) && items.length === 0;

  if (source !== "customer" && source !== "cashier") {
    return NextResponse.json({ message: "Sumber pesanan tidak valid." }, { status: 400 });
  }
  if (source === "cashier" && (!user || !["cashier", "admin"].includes(user.role))) {
    return NextResponse.json({ message: "Silakan login sebagai kasir untuk membuat order POS." }, { status: 403 });
  }
  if (source === "customer" && method === "pending") {
    return NextResponse.json({ message: "Metode pembayaran customer tidak valid." }, { status: 400 });
  }
  if (source === "customer") {
    if (method !== "cash" && method !== "xendit") {
      return NextResponse.json({ message: "Pilih bayar sekarang atau bayar di kasir." }, { status: 400 });
    }
    let { data: setting, error: settingError } = await getSupabaseAdmin()
      .from("payment_method_settings").select("customer_enabled")
      .eq("code", method).maybeSingle();
    if (settingError?.code === "42703" && settingError.message.includes("customer_enabled")) {
      const legacy = await getSupabaseAdmin().from("payment_method_settings")
        .select("enabled").eq("code", method).maybeSingle();
      setting = legacy.data ? { customer_enabled: legacy.data.enabled } : null;
      settingError = legacy.error;
    }
    if (settingError || !setting?.customer_enabled) {
      return NextResponse.json({ message: "Pilihan pembayaran ini sedang tidak tersedia." }, { status: 409 });
    }
  }
  if (!paymentMethods.includes(method as (typeof paymentMethods)[number])) {
    return NextResponse.json({ message: "Metode pembayaran tidak tersedia." }, { status: 400 });
  }
  if (!isAdminDraft && (!Array.isArray(items) || items.length < 1 || items.length > 50)) {
    return NextResponse.json({ message: "Keranjang harus berisi 1 sampai 50 menu." }, { status: 400 });
  }
  if (Array.isArray(items) && (items as unknown[]).some((rawItem) => {
    if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) return true;
    const item = rawItem as { product_id?: unknown; quantity?: unknown };
    return typeof item.product_id !== "string"
      || !uuidPattern.test(item.product_id)
      || !Number.isSafeInteger(item.quantity)
      || Number(item.quantity) < 1
      || Number(item.quantity) > 99;
  })) {
    return NextResponse.json({ message: "Menu atau jumlah item tidak valid." }, { status: 400 });
  }
  const customerName = typeof payload.customer_name === "string" ? payload.customer_name.trim() : "";
  if (!customerName || customerName.length > 80) {
    return NextResponse.json({ message: "Nama pelanggan wajib diisi (maksimal 80 karakter)." }, { status: 400 });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: order, error } = await admin.rpc("create_order_with_items", {
      p_customer_name: customerName,
      p_source: source,
      p_payment_method: method,
      p_table_number: typeof payload.table_number === "string" ? payload.table_number.trim() || null : null,
      p_items: (items ?? []).map(({ product_id, quantity }) => ({ product_id, quantity })),
    });

    if (error) {
      console.error("Create order RPC error:", error.message);
      const isExpected = /Metode pembayaran|Sumber pesanan|Nama pelanggan|Nomor meja|item pesanan|Produk tidak ditemukan|Stok |Harga produk|Total pesanan|Metode pending/i.test(error.message);
      return NextResponse.json(
        { message: isExpected ? error.message : "Order belum dapat dibuat. Pastikan SQL dan konfigurasi server sudah siap." },
        { status: isExpected ? 409 : 503 },
      );
    }

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Create order error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Order belum dapat dibuat. Pastikan SQL dan konfigurasi server sudah siap." }, { status: 503 });
  }
}
