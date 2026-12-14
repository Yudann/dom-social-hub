import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { paymentChoicesSchema } from "@/validation/payment-settings.schema";

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin")
    return NextResponse.json(
      { message: "Hanya admin yang dapat mengubah pengaturan." },
      { status: 403 },
    );

  let choices: unknown;
  try {
    choices = await request.json();
  } catch {
    /* invalid JSON */
  }
  const parsed = paymentChoicesSchema.safeParse(choices);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Pilihan pembayaran tidak valid." },
      { status: 400 },
    );
  }
  if (
    parsed.data.some(
      (choice) => choice.code === "midtrans" && choice.enabled,
    ) &&
    !(
      process.env.MIDTRANS_ENVIRONMENT === "sandbox" &&
      process.env.MIDTRANS_SERVER_KEY &&
      process.env.MIDTRANS_SIGNATURE_SECRET_KEY &&
      process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY
    )
  )
    return NextResponse.json(
      {
        message:
          "Konfigurasi Midtrans sandbox belum lengkap. Hubungi pengelola server.",
      },
      { status: 409 },
    );
  try {
    const { error } = await getSupabaseAdmin().rpc(
      "save_dom_payment_settings",
      {
        p_choices: parsed.data,
        p_actor: user.id,
      },
    );
    if (error)
      return NextResponse.json(
        {
          message: /Lengkapi rekening|panjang|tidak valid/i.test(error.message)
            ? error.message
            : "Pengaturan belum tersimpan. Periksa konfigurasi dan coba lagi.",
        },
        { status: 409 },
      );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "Save payment choices:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return NextResponse.json(
      {
        message:
          "Pengaturan belum tersimpan. Pastikan migration pembayaran terbaru sudah dijalankan.",
      },
      { status: 503 },
    );
  }
}
