import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { getCurrentUser, roleHome } from "@/lib/auth";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code && !url.searchParams.has("error")) {
    try {
      const client = await createServerSupabase();
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (!error) {
        const user = await getCurrentUser();
        const response = NextResponse.redirect(
          new URL(
            user ? roleHome[user.role] : "/login?error=access",
            url.origin,
          ),
        );
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
    } catch {
      /* Never expose provider errors. */
    }
  }
  return NextResponse.redirect(new URL("/login?error=oauth", url.origin));
}
