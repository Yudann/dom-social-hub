import "server-only";
import { verifiedStaffIdentity } from "@/lib/auth-session";
import { createServerSupabase } from "@/lib/supabase-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { StaffRole } from "@/types/order";
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
};
export const roleHome: Record<StaffRole, string> = {
  admin: "/admin/dashboard",
  cashier: "/cashier",
  kitchen: "/kitchen",
  bar: "/bar",
};
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const client = await createServerSupabase();
    const user = await verifiedStaffIdentity(client);
    if (!user) return null;
    const { data: profile, error: profileError } = await getSupabaseAdmin()
      .from("profiles")
      .select("id,name,email,role,active")
      .eq("id", user.id)
      .maybeSingle();
    if (
      profileError ||
      !profile?.active ||
      !Object.hasOwn(roleHome, profile.role ?? "")
    )
      return null;
    return {
      id: user.id,
      name: profile.name,
      email: profile.email,
      role: profile.role as StaffRole,
    };
  } catch {
    return null;
  }
}
