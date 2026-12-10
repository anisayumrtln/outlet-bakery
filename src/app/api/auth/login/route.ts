import { NextResponse } from "next/server";
import { ApiError, apiFetch } from "@/lib/api/laravelClient";
import {
  buildAuthSession,
  serializeSession,
  SESSION_COOKIE_NAME,
  type LaravelUserPayload,
} from "@/lib/auth/sessionCookie";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      expected_role?: string;
    };

    const result = await apiFetch<{
      token: string;
      user: LaravelUserPayload;
    }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: body.email ?? "",
        password: body.password ?? "",
        ...(body.expected_role ? { expected_role: body.expected_role } : {}),
      }),
    });

    const session = buildAuthSession(result.user, result.token);
    const response = NextResponse.json({ ok: true, session });

    response.cookies.set(SESSION_COOKIE_NAME, serializeSession(session), {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server backend Laravel." },
      { status: 502 }
    );
  }
}
