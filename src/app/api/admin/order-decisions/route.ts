import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
const schema = z.object({
  orderId: z.uuid(),
  requestKey: z.uuid(),
  action: z.enum([
    "note",
    "resolve",
    "reopen",
    "classify_test",
    "classify_operational",
  ]),
  reason: z.string().trim().min(10).max(2000),
  reference: z.string().trim().max(300).default(""),
});
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin")
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
      { status: 403 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: "Lengkapi keputusan dan alasan minimal 10 karakter." },
      { status: 400 },
    );
  const { data, error } = await getSupabaseAdmin().rpc(
    "record_dom_order_decision",
    {
      p_order: parsed.data.orderId,
      p_actor: user.id,
      p_action: parsed.data.action,
      p_reason: parsed.data.reason,
      p_reference: parsed.data.reference,
      p_request: parsed.data.requestKey,
    },
  );
  if (error)
    return NextResponse.json(
      {
        message:
          /sandbox|referensi|berbeda|ditemukan|Review lunas|Review hanya/.test(
            error.message,
          )
            ? error.message
            : "Keputusan belum tersimpan. Muat ulang status sebelum mencoba lagi.",
      },
      { status: 409 },
    );
  return NextResponse.json({ id: data });
}
