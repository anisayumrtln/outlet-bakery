import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  DEMO_SESSION_COOKIE_NAME,
  parseDemoSession,
} from "@/lib/auth/demoAuth";

/**
 * Mengembalikan sesi akun demo sementara dari cookie browser.
 * TODO: Ganti sepenuhnya dengan Supabase Auth saat tahap produksi.
 */
export async function GET() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DEMO_SESSION_COOKIE_NAME)?.value;
  const session = parseDemoSession(raw);
  return NextResponse.json({ session });
}
