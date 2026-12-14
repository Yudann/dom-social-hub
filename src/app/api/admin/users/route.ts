import { readListPage } from "@/lib/read-list-page";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { listPage, listSearch } from "@/lib/list-navigation";
const input = z.object({
  id: z.uuid(),
  role: z.enum(["admin", "cashier", "kitchen", "bar"]).nullable(),
  active: z.boolean(),
});
export async function GET(request: Request) {
  if ((await getCurrentUser())?.role !== "admin")
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
      { status: 403 },
    );
  const params = new URL(request.url).searchParams;
  const page = listPage(params.get("page") || undefined);
  const q = listSearch(params.get("q") || undefined);
  let query = getSupabaseAdmin()
    .from("profiles")
    .select("id,name,email,role,active,created_at", { count: "exact" });
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data, error, count } = await readListPage(
    (from, to) =>
      query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to),
    page,
  );
  return error
    ? NextResponse.json(
        { message: "Daftar staf belum tersedia." },
        { status: 503 },
      )
    : NextResponse.json(
        { rows: data, total: count ?? 0, page, pageSize: 50 },
        {
          headers: { "Cache-Control": "private, no-store" },
        },
      );
}
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin")
    return NextResponse.json(
      { message: "Akses admin diperlukan." },
      { status: 403 },
    );
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { message: "Data role tidak valid." },
      { status: 400 },
    );
  const { error } = await getSupabaseAdmin().rpc("manage_staff_access", {
    p_actor: user.id,
    p_user_id: parsed.data.id,
    p_role: parsed.data.role,
    p_active: parsed.data.active,
  });
  if (error)
    return NextResponse.json(
      {
        message: /admin terakhir|sendiri|ditemukan|aktif/i.test(error.message)
          ? error.message
          : "Perubahan akses gagal disimpan.",
      },
      { status: 409 },
    );
  return NextResponse.json({ success: true });
}
