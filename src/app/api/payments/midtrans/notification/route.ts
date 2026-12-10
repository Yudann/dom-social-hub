import { NextResponse } from "next/server";
import {
  verifyMidtransSignature,
  type MidtransStatus,
} from "@/lib/midtrans-status";
import { currentMidtransStatus, applyMidtransStatus } from "@/lib/midtrans";
export async function POST(request: Request) {
  const body = (await request
    .json()
    .catch(() => null)) as MidtransStatus | null;
  if (
    !body ||
    !verifyMidtransSignature(body, process.env.MIDTRANS_SIGNATURE_SECRET_KEY)
  )
    return NextResponse.json(
      { message: "Signature notifikasi tidak valid." },
      { status: 401 },
    );
  try {
    const current = await currentMidtransStatus(body.order_id);
    if (
      current.order_id !== body.order_id ||
      Number(current.gross_amount) !== Number(body.gross_amount)
    )
      return NextResponse.json(
        { message: "Referensi atau nominal tidak cocok." },
        { status: 400 },
      );
    // Fetch authoritative state, including fraud status; browser and webhook hints cannot set paid.
    await applyMidtransStatus(current);
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { message: "Notifikasi belum dapat diverifikasi. Silakan kirim ulang." },
      { status: 503 },
    );
  }
}
