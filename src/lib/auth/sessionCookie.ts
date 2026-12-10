import type { AuthSession, UserRole } from "@/types/bakery";

export const SESSION_COOKIE_NAME = "ob_session";

export interface LaravelUserPayload {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  role_label?: string;
}

export function buildAuthSession(
  user: LaravelUserPayload,
  token: string
): AuthSession {
  return {
    userId: String(user.id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role,
    roleLabel:
      user.role_label ??
      (user.role === "owner"
        ? "Pemilik Outlet"
        : user.role === "cashier"
          ? "Kasir"
          : "Pelanggan"),
    displayName: user.name,
    token,
  };
}

export function serializeSession(session: AuthSession): string {
  return encodeURIComponent(JSON.stringify(session));
}

export function parseSession(rawValue?: string | null): AuthSession | null {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(rawValue)) as Partial<AuthSession>;
    if (
      typeof parsed.userId === "string" &&
      typeof parsed.email === "string" &&
      typeof parsed.token === "string" &&
      parsed.token.length > 0 &&
      (parsed.role === "customer" ||
        parsed.role === "cashier" ||
        parsed.role === "owner")
    ) {
      return {
        userId: parsed.userId,
        name: parsed.name ?? parsed.displayName ?? parsed.email,
        email: parsed.email,
        phone: parsed.phone ?? null,
        role: parsed.role,
        roleLabel:
          parsed.roleLabel ??
          (parsed.role === "owner"
            ? "Pemilik Outlet"
            : parsed.role === "cashier"
              ? "Kasir"
              : "Pelanggan"),
        displayName: parsed.displayName ?? parsed.name ?? parsed.email,
        token: parsed.token,
      };
    }
    return null;
  } catch {
    return null;
  }
}
