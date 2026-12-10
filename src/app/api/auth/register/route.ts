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
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      password_confirmation?: string;
    };

    const result = await apiFetch<{
      token: string;
      user: LaravelUserPayload;
    }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: body.name ?? "",
        email: body.email ?? "",
        phone: body.phone ?? "",
        password: body.password ?? "",
        password_confirmation: body.password_confirmation ?? "",
      }),
    });

    const session = buildAuthSession(result.user, result.token);
    const response = NextResponse.json({ ok: true, session }, { status: 201 });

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
