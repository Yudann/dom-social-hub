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


  const isCashier = pathname.startsWith("/cashier");
  const isKitchen = pathname.startsWith("/kitchen");
  const isBar = pathname.startsWith("/bar");


  if(
    (isAdmin || isCashier || isKitchen || isBar)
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

    let user: { role?: string };
    try {
      user = JSON.parse(session) as { role?: string };
    } catch {
      return NextResponse.redirect(new URL("/login", request.url));
    }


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

    if (isKitchen && user.role !== "kitchen" && user.role !== "admin") {
      return NextResponse.redirect(new URL("/cashier", request.url));
    }

    if (isBar && user.role !== "bar" && user.role !== "admin") {
      return NextResponse.redirect(new URL("/cashier", request.url));
    }

  }


  return NextResponse.next();

}


export const config = {
  matcher:[
    "/admin/:path*",
    "/cashier/:path*",
    "/kitchen/:path*",
    "/bar/:path*",
  ],
};
