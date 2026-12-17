"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BreadLogoIcon } from "@/components/ui/BakeryDoodles";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBakery } from "@/context/BakeryContext";
import type { UserRole } from "@/types/bakery";

export function LoginView({ initialTab = "login" }: { initialTab?: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, logout, auth, showToast } = useBakery();

  const roleParam = searchParams.get("role");
  const nextPath = searchParams.get("next");
  const errorParam = searchParams.get("error");

  const isStaffPortal = roleParam === "cashier" || roleParam === "owner";
  const portalRole: UserRole =
    roleParam === "owner"
      ? "owner"
      : roleParam === "cashier"
        ? "cashier"
        : "customer";

  const [customerTab, setCustomerTab] = useState<"login" | "register">(
    isStaffPortal ? "login" : initialTab
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Field tambahan untuk tab Daftar pelanggan
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPasswordConfirm, setRegPasswordConfirm] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "akses_ditolak"
      ? "Akun Anda tidak memiliki izin untuk halaman tersebut. Silakan masuk dengan akun yang sesuai."
      : null
  );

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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await login(email, password, portalRole);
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== regPasswordConfirm) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        name: regName.trim(),
        email: email.trim(),
        phone: regPhone.trim(),
        password,
        password_confirmation: regPasswordConfirm,
      });

      if (!result.ok) {
        setError(result.message ?? "Gagal mendaftar.");
        return;
      }

      showToast("Akun pelanggan berhasil dibuat!");
      router.push("/");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutFirst = async () => {
    await logout();
    router.refresh();
  };

  const staffTitle = portalRole === "owner" ? "Login Owner" : "Login Kasir";
  const staffSubtitle =
    portalRole === "owner"
      ? "Masuk ke dashboard pemilik untuk analitik penjualan, stok bahan baku, produk, dan akun kasir."
      : "Masuk ke portal kasir untuk memproses pesanan pelanggan dan transaksi outlet.";

  return (
    <div className="bakery-theme bakery-pattern-bg min-h-screen flex items-center justify-center p-4 sm:p-6">
      <Card padding="lg" className="w-full max-w-[460px] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-display text-[26px] font-bold text-[var(--bakery-ink)] no-underline"
          >
            <BreadLogoIcon className="w-6 h-6" />
            <span>Outlet Bakery</span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-[var(--bakery-muted)] hover:text-[var(--bakery-ink)] no-underline"
          >
            ← Beranda
          </Link>
        </div>

        {isStaffPortal ? (
          <div>
            <Badge tone={portalRole === "owner" ? "caramel" : "primary"}>
              Portal Khusus {portalRole === "owner" ? "Pemilik" : "Kasir"}
            </Badge>
            <h1 className="font-display text-[34px] font-bold mt-2">{staffTitle}</h1>
            <p className="text-[var(--bakery-muted)] mt-1 mb-0 text-sm">
              {staffSubtitle}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <h1 className="font-display text-[34px] font-bold">
                {customerTab === "login" ? "Masuk Pelanggan" : "Daftar Pelanggan"}
              </h1>
              <p className="text-[var(--bakery-muted)] mt-1 mb-0 text-sm">
                {customerTab === "login"
                  ? "Masuk untuk memantau riwayat pesanan dan checkout lebih cepat."
                  : "Buat akun pelanggan baru untuk mulai memesan roti hangat."}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Masuk atau daftar akun pelanggan"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[var(--bakery-cream-soft)] border-2 border-[var(--bakery-ink)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={customerTab === "login"}
                onClick={() => {
                  setCustomerTab("login");
                  setError(null);
                }}
                className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer border-0 transition-colors ${
                  customerTab === "login"
                    ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)]"
                    : "bg-transparent text-[var(--bakery-ink)]"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={customerTab === "register"}
                onClick={() => {
                  setCustomerTab("register");
                  setError(null);
                }}
                className={`min-h-[44px] rounded-full text-xs font-bold cursor-pointer border-0 transition-colors ${
                  customerTab === "register"
                    ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)]"
                    : "bg-transparent text-[var(--bakery-ink)]"
                }`}
              >
                Daftar
              </button>
            </div>
          </div>
        )}

        {auth && (
          <Card tone="pastel" padding="sm" className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs">
              Sedang masuk sebagai <strong>{auth.displayName}</strong> ({auth.roleLabel})
            </span>
            <Button type="button" variant="outline" size="sm" onClick={handleSignOutFirst}>
              Keluar dulu
            </Button>
          </Card>
        )}

        {customerTab === "login" || isStaffPortal ? (
          <form onSubmit={handleLoginSubmit} className="grid gap-3">
            <div>
              <label htmlFor="login-email" className="block mb-1 text-xs font-semibold">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portalRole === "owner"
                    ? "pemilik@outletbakery.id"
                    : portalRole === "cashier"
                      ? "kasir@outletbakery.id"
                      : "pelanggan@outletbakery.id"
                }
                autoComplete="email"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block mb-1 text-xs font-semibold">
                Kata sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
              />
            </div>

            {error && (
              <p role="alert" className="text-[var(--bakery-danger-ink)] font-semibold text-sm m-0">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting
                ? "Memverifikasi..."
                : isStaffPortal
                  ? `Masuk ke ${staffTitle}`
                  : "Masuk"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="grid gap-3">
            <div>
              <label htmlFor="reg-name" className="block mb-1 text-xs font-semibold">
                Nama lengkap
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Contoh: Siti Rahma"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block mb-1 text-xs font-semibold">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block mb-1 text-xs font-semibold">
                Nomor WhatsApp
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                minLength={8}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="081234567890"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="reg-pass" className="block mb-1 text-xs font-semibold">
                  Kata sandi
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 karakter"
                />
              </div>
              <div>
                <label htmlFor="reg-pass2" className="block mb-1 text-xs font-semibold">
                  Ulangi sandi
                </label>
                <input
                  id="reg-pass2"
                  type="password"
                  required
                  minLength={6}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] text-sm"
                  value={regPasswordConfirm}
                  onChange={(e) => setRegPasswordConfirm(e.target.value)}
                  placeholder="Ketik ulang"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[var(--bakery-danger-ink)] font-semibold text-sm m-0">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting ? "Mendaftarkan..." : "Daftar akun"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
