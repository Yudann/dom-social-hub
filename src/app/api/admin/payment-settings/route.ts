import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const codes = ["cash", "transfer", "qris", "xendit"] as const;

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return NextResponse.json({ message: "Hanya admin yang dapat mengubah pengaturan." }, { status: 403 });

  let choices: unknown;
  try { choices = await request.json(); } catch { /* invalid JSON */ }
  if (!Array.isArray(choices) || choices.length !== codes.length ||
      codes.some((code) => !choices.some((choice) => choice?.code === code)) ||
      choices.some((choice) => !codes.includes(choice?.code) || typeof choice.enabled !== "boolean" ||
        typeof choice.customer_enabled !== "boolean" ||
        (choice.customer_enabled && (!choice.enabled || !["cash", "xendit"].includes(choice.code)))) ||
      !choices.some((choice) => choice.customer_enabled) || !choices.some((choice) => choice.enabled)) {
    return NextResponse.json({ message: "Pilihan pembayaran tidak valid." }, { status: 400 });
  }
  try {
    const { error } = await getSupabaseAdmin().rpc("save_payment_choices", {
      p_choices: choices.map(({ code, enabled, customer_enabled }) => ({ code, enabled, customer_enabled })),
    });
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Save payment choices:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ message: "Pengaturan belum tersimpan. Pastikan migration pembayaran terbaru sudah dijalankan." }, { status: 503 });
  }
}
