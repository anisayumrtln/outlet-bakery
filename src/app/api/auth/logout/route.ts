import { NextResponse } from "next/server";
import { DEMO_SESSION_COOKIE_NAME } from "@/lib/auth/demoAuth";

/**
 * Menghapus cookie sesi demo sementara.
 * TODO: Ganti sepenuhnya dengan Supabase Auth saat tahap produksi.
 */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEMO_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
