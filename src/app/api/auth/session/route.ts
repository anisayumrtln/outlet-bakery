import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { apiFetch } from "@/lib/api/laravelClient";
import {
  buildAuthSession,
  parseSession,
  serializeSession,
  SESSION_COOKIE_NAME,
  type LaravelUserPayload,
} from "@/lib/auth/sessionCookie";

export async function GET() {
  const cookieStore = await cookies();
  const parsed = parseSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  if (!parsed) {
    return NextResponse.json({ session: null });
  }

  try {
    const me = await apiFetch<{ user: LaravelUserPayload }>("/api/v1/auth/me", {
      token: parsed.token,
    });
    const refreshed = buildAuthSession(me.user, parsed.token);
    const response = NextResponse.json({ session: refreshed });
    response.cookies.set(SESSION_COOKIE_NAME, serializeSession(refreshed), {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    const response = NextResponse.json({ session: null });
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return response;
  }
}
