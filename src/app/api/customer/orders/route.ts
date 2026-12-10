import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/order-server";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    !Array.isArray(body?.ids) ||
    body.ids.length > 50 ||
    body.ids.some((id: unknown) => typeof id !== "string")
  )
    return NextResponse.json(
      { message: "Daftar pesanan tidak valid." },
      { status: 400 },
    );
  const results = await Promise.allSettled(
    body.ids.map((id: string) => getOrderById(id)),
  );
  if (
    results.some(
      (result) =>
        result.status === "rejected" &&
        result.reason instanceof Error &&
        result.reason.message === "Pesanan belum dapat dimuat",
    )
  )
    return NextResponse.json(
      { message: "Riwayat pesanan belum dapat dimuat. Coba kembali." },
      { status: 503 },
    );
  return NextResponse.json(
    results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    ),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
