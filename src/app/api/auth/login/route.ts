import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json(
    {
      message: "Login password telah dinonaktifkan. Gunakan akun Google staf.",
    },
    { status: 410 },
  );
}
