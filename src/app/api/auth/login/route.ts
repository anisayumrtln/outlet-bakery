import { NextResponse } from "next/server";
import {
  authenticateDemoAccount,
  DEMO_SESSION_COOKIE_NAME,
  serializeDemoSession,
} from "@/lib/auth/demoAuth";

/**
 * Route login sementara berbasis cookie untuk akun demo kasir & pemilik.
 * TODO: Ganti sepenuhnya dengan Supabase Auth saat tahap produksi.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email ?? "";
    const password = body.password ?? "";

    const demoSession = authenticateDemoAccount(email, password);
    if (!demoSession) {
      return NextResponse.json(
        { ok: false, message: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      session: demoSession,
    });

    response.cookies.set(
      DEMO_SESSION_COOKIE_NAME,
      serializeDemoSession(demoSession),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24, // 24 jam
      }
    );

    return response;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}
