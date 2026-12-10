"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";
import type { UserRole } from "@/types/bakery";

const ROLE_OPTIONS: Array<{
  role: UserRole;
  label: string;
  hint: string;
  placeholderEmail: string;
}> = [
  {
    role: "customer",
    label: "Pelanggan",
    hint: "Masuk untuk memesan roti & melacak riwayat pesanan Anda.",
    placeholderEmail: "pelanggan@outletbakery.id",
  },
  {
    role: "cashier",
    label: "Kasir",
    hint: "Portal POS outlet, proses pesanan masuk & pembayaran.",
    placeholderEmail: "kasir@outletbakery.id",
  },
  {
    role: "owner",
    label: "Pemilik",
    hint: "Dashboard analitik penjualan, stok, produk, karyawan & laporan.",
    placeholderEmail: "pemilik@outletbakery.id",
  },
];

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, logout, auth, showToast } = useBakery();

  const roleParam = searchParams.get("role");
  const nextPath = searchParams.get("next");
  const errorParam = searchParams.get("error");

  const initialRole: UserRole =
    roleParam === "owner"
      ? "owner"
      : roleParam === "cashier"
        ? "cashier"
        : "customer";

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "akses_ditolak"
      ? "Akun Anda tidak memiliki izin untuk halaman tersebut. Silakan masuk dengan peran yang sesuai."
      : null
  );

  const activeRoleMeta =
    ROLE_OPTIONS.find((r) => r.role === selectedRole) ?? ROLE_OPTIONS[0];

  const resolveDestination = (role: UserRole) => {
    if (nextPath && nextPath.startsWith("/")) {
      const targetNeedsOwner =
        nextPath === "/pemilik" || nextPath.startsWith("/pemilik/");
      const targetNeedsCashier =
        nextPath === "/kasir" || nextPath.startsWith("/kasir/");
      if (
        (targetNeedsOwner && role === "owner") ||
        (targetNeedsCashier && role === "cashier") ||
        (!targetNeedsOwner && !targetNeedsCashier && role === "customer")
      ) {
        return nextPath;
      }
    }
    if (role === "owner") return "/pemilik";
    if (role === "cashier") return "/kasir";
    return "/";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await login(email, password, selectedRole);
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

  const handleQuickFill = (role: UserRole) => {
    setSelectedRole(role);
    setError(null);
    if (role === "customer") {
      setEmail("pelanggan@outletbakery.id");
      setPassword("pelanggan123");
    } else if (role === "cashier") {
      setEmail("kasir@outletbakery.id");
      setPassword("kasir123");
    } else {
      setEmail("pemilik@outletbakery.id");
      setPassword("pemilik123");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <section
        className="ob-card w-full max-w-[460px]"
        aria-labelledby="login-heading"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="font-display text-[26px] font-bold text-[var(--ink)] no-underline"
          >
            Outlet Bakery
          </Link>
          <Link href="/" className="text-xs text-[var(--mut)] hover:text-[var(--ink)]">
            ← Beranda
          </Link>
        </div>

        <h1 id="login-heading" className="text-[30px] font-bold">
          Masuk ke Akun
        </h1>
        <p className="text-[var(--mut)] mt-1 mb-4 text-sm">{activeRoleMeta.hint}</p>

        {/* Pilihan Portal Peran */}
        <div
          className="grid grid-cols-3 gap-1.5 bg-[var(--line)] p-1 rounded-2xl mb-4"
          role="tablist"
          aria-label="Pilih peran login"
        >
          {ROLE_OPTIONS.map((opt) => {
            const active = selectedRole === opt.role;
            return (
              <button
                key={opt.role}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedRole(opt.role);
                  setError(null);
                }}
                className={`min-h-[40px] rounded-xl text-xs font-semibold cursor-pointer border-0 transition-colors ${
                  active
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "bg-transparent text-[var(--ink)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {auth && (
          <div className="bg-[var(--soft)] rounded-[14px] p-3.5 mb-4 text-[13px] flex items-center justify-between gap-2 flex-wrap">
            <span>
              Sedang masuk sebagai <strong>{auth.displayName}</strong> ({auth.roleLabel})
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
              placeholder={activeRoleMeta.placeholderEmail}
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

          <button type="submit" disabled={submitting} className="ob-btn">
            {submitting ? "Memverifikasi..." : `Masuk sebagai ${activeRoleMeta.label}`}
          </button>
        </form>

        {selectedRole === "customer" && (
          <p className="text-center text-xs text-[var(--mut)] mt-3 mb-0">
            Belum punya akun pelanggan?{" "}
            <Link href="/register" className="text-[var(--acc)] font-semibold underline">
              Daftar sekarang
            </Link>
          </p>
        )}

        <div className="mt-4 pt-3 border-t border-[var(--line)]">
          <small className="block text-[var(--mut)] mb-2 text-xs">
            Isi cepat akun bawaan MySQL (Seeder):
          </small>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickFill("customer")}
              className="ob-chip !py-1.5 !px-3 text-xs"
            >
              Pelanggan
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill("cashier")}
              className="ob-chip !py-1.5 !px-3 text-xs"
            >
              Kasir
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill("owner")}
              className="ob-chip !py-1.5 !px-3 text-xs"
            >
              Pemilik
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
