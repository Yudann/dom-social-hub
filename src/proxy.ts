import {
  NextResponse
} from "next/server";

import type {
  NextRequest
} from "next/server";


export function proxy(
 request: NextRequest
){

  const session =
    request.cookies.get("session")?.value;


  const pathname =
    request.nextUrl.pathname;


  const isAdmin =
    pathname.startsWith("/admin");


  const isCashier =
    pathname.startsWith("/cashier");


  if(
    (isAdmin || isCashier)
    &&
    !session
  ){
    return NextResponse.redirect(
      new URL(
        "/login",
        request.url
      )
    );
  }


  if(session){

    const user =
      JSON.parse(session);


    if(
      isAdmin &&
      user.role !== "admin"
    ){

      return NextResponse.redirect(
        new URL(
          "/cashier",
          request.url
        )
      );

    }


    if(
      isCashier &&
      user.role !== "cashier"
    ){

      return NextResponse.redirect(
        new URL(
          "/admin/dashboard",
          request.url
        )
      );

    }

  }


  return NextResponse.next();

}


export const config = {
  matcher:[
    "/admin/:path*",
    "/cashier/:path*",
  ],
};