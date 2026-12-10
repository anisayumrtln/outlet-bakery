import { NextResponse, type NextRequest } from "next/server";
import {
  parseSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/sessionCookie";
import type { StaffRole, UserRole } from "@/types/bakery";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isCashierRoute = pathname === "/kasir" || pathname.startsWith("/kasir/");
  const isOwnerRoute = pathname === "/pemilik" || pathname.startsWith("/pemilik/");
  const isLoginRoute = pathname === "/login" || pathname === "/register";

  if (!isCashierRoute && !isOwnerRoute && !isLoginRoute) {
    return NextResponse.next();
  }

  const session = parseSession(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  const currentRole: UserRole | null = session?.role ?? null;

  if (isLoginRoute) {
    const hasError = Boolean(searchParams.get("error"));
    if (currentRole && !hasError) {
      const targetPath =
        currentRole === "owner"
          ? "/pemilik"
          : currentRole === "cashier"
            ? "/kasir"
            : "/";
      return NextResponse.redirect(new URL(targetPath, request.url));
    }
    return NextResponse.next();
  }

  const requiredRole: StaffRole = isOwnerRoute ? "owner" : "cashier";

  if (!currentRole) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (currentRole !== requiredRole) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("error", "akses_ditolak");
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/kasir",
    "/kasir/:path*",
    "/pemilik",
    "/pemilik/:path*",
    "/login",
    "/register",
  ],
};
