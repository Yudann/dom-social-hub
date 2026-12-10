import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
export async function POST() {
  const client = await createServerSupabase();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error)
    return NextResponse.json(
      { message: "Logout gagal. Coba lagi." },
      { status: 503 },
    );
  const response = NextResponse.json({ success: true });
  response.cookies.delete("session");
  return response;
}
