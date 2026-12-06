import type { AuthSession, StaffRole } from "@/types/bakery";

/**
 * CATATAN PENGEMBANGAN (SEMENTARA):
 * Dua akun demo berbasis cookie di bawah ini digunakan untuk tahap pengembangan
 * dan pengujian alur navigasi/role tanpa setup user Supabase terlebih dahulu.
 * Pada tahap berikutnya, autentikasi ini akan digantikan sepenuhnya oleh Supabase Auth.
 */
export const DEMO_SESSION_COOKIE_NAME = "ob_demo_session";

export interface DemoAccountRecord {
  email: string;
  password: string;
  role: StaffRole;
  displayName: string;
}

export const DEMO_ACCOUNTS: DemoAccountRecord[] = [
  {
    email: "kasir@outletbakery.id",
    password: "kasir123",
    role: "cashier",
    displayName: "Kasir Outlet",
  },
  {
    email: "pemilik@outletbakery.id",
    password: "pemilik123",
    role: "owner",
    displayName: "Pemilik Outlet",
  },
];

export function authenticateDemoAccount(
  email: string,
  password: string
): AuthSession | null {
  const cleanEmail = email.trim().toLowerCase();
  const matched = DEMO_ACCOUNTS.find(
    (acc) => acc.email.toLowerCase() === cleanEmail && acc.password === password
  );

  if (!matched) return null;

  return {
    userId: `demo-${matched.role}`,
    email: matched.email,
    role: matched.role,
    displayName: matched.displayName,
  };
}

export function serializeDemoSession(session: AuthSession): string {
  return encodeURIComponent(JSON.stringify(session));
}

export function parseDemoSession(rawValue?: string | null): AuthSession | null {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(rawValue)) as Partial<AuthSession>;
    if (
      typeof parsed.userId === "string" &&
      typeof parsed.email === "string" &&
      (parsed.role === "cashier" || parsed.role === "owner") &&
      typeof parsed.displayName === "string"
    ) {
      return {
        userId: parsed.userId,
        email: parsed.email,
        role: parsed.role,
        displayName: parsed.displayName,
      };
    }
    return null;
  } catch {
    return null;
  }
}
