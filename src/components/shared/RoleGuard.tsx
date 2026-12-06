"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";
import type { StaffRole } from "@/types/bakery";

interface RoleGuardProps {
  requiredRole: StaffRole;
  children: React.ReactNode;
}

export function RoleGuard({ requiredRole, children }: RoleGuardProps) {
  const { auth, authReady, logout } = useBakery();
  const pathname = usePathname();
  const router = useRouter();

  if (!authReady) {
    return (
      <div className="ob-card max-w-[460px] mx-auto mt-4">
        <p className="text-[var(--mut)] m-0">Memeriksa sesi masuk...</p>
      </div>
    );
  }

  const roleTitle = requiredRole === "cashier" ? "Kasir" : "Pemilik Outlet";

  if (!auth) {
    return (
      <section
        className="ob-card max-w-[480px] mx-auto mt-4"
        aria-labelledby="akses-terbatas-title"
      >
        <span className="ob-tag mb-2">Perlu masuk</span>
        <h1 id="akses-terbatas-title" className="text-[28px] font-bold mt-1">
          Halaman khusus {roleTitle}
        </h1>
        <p className="text-[var(--mut)] mt-2">
          Silakan masuk dengan akun <strong>{roleTitle}</strong> untuk mengakses halaman
          ini.
        </p>

        <div className="mt-4">
          <Link
            href={`/login?role=${requiredRole}&next=${encodeURIComponent(pathname)}`}
            className="ob-btn block text-center no-underline !mt-0"
          >
            Masuk di halaman login
          </Link>
        </div>
      </section>
    );
  }

  if (auth.role !== requiredRole) {
    const handleSwitch = async () => {
      await logout();
      router.push(`/login?role=${requiredRole}&next=${encodeURIComponent(pathname)}`);
      router.refresh();
    };

    return (
      <section
        className="ob-card max-w-[480px] mx-auto mt-4"
        aria-labelledby="akses-peran-lain-title"
      >
        <span className="ob-tag mb-2">Peran berbeda</span>
        <h1 id="akses-peran-lain-title" className="text-[28px] font-bold mt-1">
          Anda masuk sebagai {auth.displayName}
        </h1>
        <p className="text-[var(--mut)] mt-2">
          Halaman ini khusus untuk peran <strong>{roleTitle}</strong>. Keluar dan masuk
          dengan akun {roleTitle} untuk melanjutkan.
        </p>
        <div className="mt-4">
          <button type="button" onClick={handleSwitch} className="ob-btn !mt-0">
            Ganti akun ke {roleTitle}
          </button>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
