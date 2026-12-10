import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json(
    {
      message:
        "Pembuatan transaksi Xendit dihentikan. Transaksi lama tetap diverifikasi melalui webhook Xendit.",
    },
    { status: 410 },
  );
}
