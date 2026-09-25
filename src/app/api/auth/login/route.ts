import { NextResponse } from "next/server";
import { loginService } from "@/services/auth.service";


export async function POST(
 request: Request
) {

  const body = await request.json();


  try {

    const user = await loginService({
      email: body.email,
      password: body.password,
    });


    const response = NextResponse.json({
      success:true,
      user,
    });


    response.cookies.set(
      "session",
      JSON.stringify(user),
      {
        httpOnly:true,
        secure:false,
        sameSite:"lax",
        maxAge:60 * 60 * 24,
        path:"/",
      }
    );


    return response;


  } catch(error){

    return NextResponse.json(
      {
        message:
        error instanceof Error
        ? error.message
        : "Login gagal"
      },
      {
        status:401
      }
    );

  }

}