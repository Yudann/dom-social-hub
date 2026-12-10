import { verifiedStaffIdentity } from "@/lib/auth-session";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function proxy(request: NextRequest) {
  if (process.env.DOM_MAINTENANCE_MODE === "true") {
    return new NextResponse(
      "Dom Social Hub sedang diperbarui. Silakan coba kembali beberapa saat lagi.",
      {
        status: 503,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Retry-After": "60",
        },
      },
    );
  }
  const path = request.nextUrl.pathname;
  if (!/^\/(admin|cashier|kitchen|bar)(\/|$)/.test(path))
    return NextResponse.next({ request });
  let response = NextResponse.next({ request });
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return NextResponse.redirect(
      new URL("/login?error=configuration", request.url),
    );
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  let user;
  let profile;
  try {
    user = await verifiedStaffIdentity(client);
    const result = user
      ? await client
          .from("profiles")
          .select("role,active")
          .eq("id", user.id)
          .maybeSingle()
      : { data: null, error: null };
    if (result.error) throw result.error;
    profile = result.data;
  } catch {
    const unavailable = NextResponse.redirect(
      new URL("/login?error=service", request.url),
    );
    response.cookies
      .getAll()
      .forEach((cookie) => unavailable.cookies.set(cookie));
    unavailable.headers.set("Cache-Control", "private, no-store");
    return unavailable;
  }
  const required = path.startsWith("/admin")
    ? "admin"
    : path.startsWith("/cashier")
      ? "cashier"
      : path.startsWith("/kitchen")
        ? "kitchen"
        : "bar";
  if (
    !profile?.active ||
    (profile.role !== "admin" && profile.role !== required)
  ) {
    const denied = NextResponse.redirect(
      new URL("/login?error=" + (user ? "access" : "session"), request.url),
    );
    response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
    denied.headers.set("Cache-Control", "private, no-store");
    return denied;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health$).*)"],
};
