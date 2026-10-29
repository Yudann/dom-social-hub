import { cookies } from "next/headers";
import { verifySessionToken, type SessionUser } from "@/lib/session-token";

export type { SessionUser };


export async function getCurrentUser() {
  const cookieStore = await cookies();

  return verifySessionToken(cookieStore.get("session")?.value);
}
