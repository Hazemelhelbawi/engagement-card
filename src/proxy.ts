import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAdminEnv } from "@/lib/env";
import { COOKIE_NAME, readSession } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const adminEnv = getAdminEnv();
  const signedIn = adminEnv ? await readSession(token, adminEnv.sessionSecret) : false;

  if (pathname === "/admin/login") {
    if (signedIn) return NextResponse.redirect(new URL("/admin", request.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!signedIn) return NextResponse.redirect(new URL("/admin/login", request.url));
    return NextResponse.next();
  }

  if (
    pathname.startsWith("/api/admin") &&
    pathname !== "/api/admin/login" &&
    pathname !== "/api/admin/logout"
  ) {
    if (!signedIn) {
      return NextResponse.json(
        { ok: false, error: "unauthorized" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
