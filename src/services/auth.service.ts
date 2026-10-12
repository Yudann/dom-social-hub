import { supabase } from "@/lib/supabase";
import { StaffRole } from "@/types/order";

export type LoginPayload = {
  email: string;
  password: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
};


export async function loginService(
  payload: LoginPayload
): Promise<AuthUser> {

  const { data, error } = await supabase
    .from("users")
    .select(`
      id,
      name,
      email,
      role
    `)
    .eq("email", payload.email)
    .eq("password", payload.password)
    .single();


  if (error || !data) {
    throw new Error(
      "Email atau password tidak sesuai"
    );
  }


  return data as AuthUser;
}
