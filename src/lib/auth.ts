import { cookies } from "next/headers";
import { StaffRole } from "@/types/order";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
};


export async function getCurrentUser() {
  const cookieStore = await cookies();

  const session = cookieStore.get("session")?.value;


  if (!session) {
    return null;
  }


  try {
    return JSON.parse(session) as SessionUser;
  } catch {
    return null;
  }
}
