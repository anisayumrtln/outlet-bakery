"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";
import { DEMO_ACCOUNTS } from "@/lib/auth/demoAuth";
import type { StaffRole } from "@/types/bakery";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, logout, auth, showToast } = useBakery();

  const roleParam = searchParams.get("role");
  const nextPath = searchParams.get("next");
  const errorParam = searchParams.get("error");

  const defaultEmail =
    roleParam === "owner" ? "pemilik@outletbakery.id" : "kasir@outletbakery.id";

  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "akses_ditolak"
      ? "Akun Anda tidak memiliki izin untuk halaman tersebut. Silakan masuk dengan akun yang sesuai."
      : null
  );

  const resolveDestination = (role: StaffRole) => {
    if (nextPath && nextPath.startsWith("/")) {
      const targetNeedsOwner =
        nextPath === "/pemilik" || nextPath.startsWith("/pemilik/");
      const targetNeedsCashier =
        nextPath === "/kasir" || nextPath.startsWith("/kasir/");
      if (
        (targetNeedsOwner && role === "owner") ||
        (targetNeedsCashier && role === "cashier")
      ) {
        return nextPath;
      }
    }
    return role === "owner" ? "/pemilik" : "/kasir";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await login(email, password);
      if (!result.ok || !result.role) {
        setError(result.message ?? "Gagal masuk.");
        return;
      }

      showToast("Berhasil masuk");
      const target = resolveDestination(result.role);
      router.push(target);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutFirst = async () => {
    await logout();
    router.refresh();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <section
        className="ob-card w-full max-w-[440px]"
        aria-labelledby="login-heading"
      >
        <div className="mb-3">
          <Link
            href="/"
            className="font-display text-[26px] font-bold text-[var(--ink)] no-underline"
          >
            Outlet Bakery
          </Link>
        </div>

        <h1 id="login-heading" className="text-[30px] font-bold">
          Login staf
        </h1>
        <p className="text-[var(--mut)] mt-1 mb-4">
          Masuk sebagai <strong>Kasir</strong> atau <strong>Pemilik Outlet</strong>.
        </p>

        {auth && (
          <div className="bg-[var(--soft)] rounded-[14px] p-3.5 mb-4 text-[13px] flex items-center justify-between gap-2 flex-wrap">
            <span>
              Sedang masuk sebagai <strong>{auth.displayName}</strong>
            </span>
            <button
              type="button"
              onClick={handleSignOutFirst}
              className="ob-chip !py-1 !px-3 text-xs"
            >
              Keluar dulu
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-3">
          <div>
            <label htmlFor="login-email" className="block mb-1 text-[13px] font-medium">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              className="ob-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kasir@outletbakery.id"
              autoComplete="email"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block mb-1 text-[13px] font-medium"
            >
              Kata sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              className="ob-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p role="alert" className="text-[#8a3f23] font-medium text-sm m-0">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="ob-btn !mt-1">
            {submitting ? "Memeriksa akun..." : "Masuk"}
          </button>
        </form>

        {/* Akun demo sementara berbasis cookie — akan diganti Supabase Auth di tahap berikutnya */}
        <div className="bg-[var(--soft)] rounded-[16px] p-4 mt-4 text-[13px]">
          <strong className="block mb-1.5">Akun demo sementara</strong>
          <ul className="m-0 pl-4 space-y-1 text-[var(--ink)]">
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.email}>
                <strong>{acc.displayName}:</strong> <code>{acc.email}</code> /{" "}
                <code>{acc.password}</code>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-center mt-4 mb-0 text-[13px]">
          <Link href="/" className="text-[var(--acc)] underline">
            Kembali ke beranda pelanggan
          </Link>
        </p>
      </section>
    </div>
  );
}
