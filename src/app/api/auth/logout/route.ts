import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/laravelClient";
import {
  parseSession,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/sessionCookie";

export async function POST() {
  const cookieStore = await cookies();
  const current = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (current?.token) {
    try {
      await apiFetch("/api/v1/auth/logout", {
        method: "POST",
        token: current.token,
      });
    } catch {
      // Abaikan error revoke token jika backend offline
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
