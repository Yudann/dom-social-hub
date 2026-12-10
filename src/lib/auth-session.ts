import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export async function verifiedStaffIdentity(client: SupabaseClient) {
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (
    error ||
    !user ||
    !user.identities?.some((identity) => identity.provider === "google")
  )
    return null;
  const claims = await client.auth.getClaims();
  const sessionId = claims.data?.claims.session_id;
  if (
    claims.error ||
    claims.data?.claims.sub !== user.id ||
    typeof sessionId !== "string" ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(sessionId)
  )
    return null;
  const active = await getSupabaseAdmin().rpc("staff_session_active", {
    p_user_id: user.id,
    p_session_id: sessionId,
  });
  return !active.error && active.data === true ? user : null;
}
