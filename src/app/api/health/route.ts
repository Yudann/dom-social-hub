import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const checkedAt = new Date().toISOString();
  const { count, error } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true });

  if (error) {
    return NextResponse.json(
      { status: "degraded", database: "unavailable", checkedAt },
      { status: 503 },
    );
  }

  return NextResponse.json({
    status: "ok",
    database: "connected",
    productCount: count ?? 0,
    checkedAt,
  });
}
