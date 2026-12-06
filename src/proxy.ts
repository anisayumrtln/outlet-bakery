import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  DEMO_SESSION_COOKIE_NAME,
  parseDemoSession,
} from "@/lib/auth/demoAuth";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { StaffRole } from "@/types/bakery";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isCashierRoute = pathname === "/kasir" || pathname.startsWith("/kasir/");
  const isOwnerRoute = pathname === "/pemilik" || pathname.startsWith("/pemilik/");
  const isLoginRoute = pathname === "/login";

  if (!isCashierRoute && !isOwnerRoute && !isLoginRoute) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  // 1. Cek sesi cookie akun demo sementara terlebih dahulu
  // TODO: Hapus pengecekan cookie demo saat beralih penuh ke Supabase Auth.
  const demoSession = parseDemoSession(
    request.cookies.get(DEMO_SESSION_COOKIE_NAME)?.value
  );
  let currentRole: StaffRole | null = demoSession?.role ?? null;

  // 2. Jika belum ada sesi demo dan Supabase terkonfigurasi, cek sesi Supabase Auth
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!currentRole && configured) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "cashier" || profile?.role === "owner") {
        currentRole = profile.role;
      }
    }
  }

  // Jika user sudah login dan membuka /login tanpa pesan error, arahkan sesuai perannya
  if (isLoginRoute) {
    const hasError = Boolean(searchParams.get("error"));
    if (currentRole && !hasError) {
      const targetPath = currentRole === "owner" ? "/pemilik" : "/kasir";
      return NextResponse.redirect(new URL(targetPath, request.url));
    }
    return response;
  }

  const requiredRole: StaffRole = isOwnerRoute ? "owner" : "cashier";

  // Belum login -> arahkan ke /login
  if (!currentRole) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Peran tidak sesuai (/kasir/* khusus kasir, /pemilik/* khusus pemilik) -> arahkan ke /login
  if (currentRole !== requiredRole) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("error", "akses_ditolak");
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/kasir", "/kasir/:path*", "/pemilik", "/pemilik/:path*", "/login"],
};
