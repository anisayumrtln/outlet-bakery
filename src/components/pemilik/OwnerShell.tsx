"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";

const OWNER_NAV = [
  { href: "/pemilik", label: "Ringkasan", shortLabel: "Ringkasan", icon: "◫" },
  { href: "/pemilik/produk", label: "Produk", shortLabel: "Produk", icon: "🥐" },
  { href: "/pemilik/stok", label: "Bahan Baku", shortLabel: "Bahan", icon: "☰" },
  { href: "/pemilik/transaksi", label: "Transaksi", shortLabel: "Transaksi", icon: "▤" },
  { href: "/pemilik/karyawan", label: "Karyawan Kasir", shortLabel: "Kasir", icon: "☺" },
  { href: "/pemilik/kanal", label: "Kanal Online", shortLabel: "Kanal", icon: "↗" },
];

export function OwnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, logout } = useBakery();

  const handleLogout = async () => {
    await logout();
    router.push("/login?role=owner");
    router.refresh();
  };

  return (
    <div className="bakery-theme min-h-screen flex flex-col md:flex-row bg-[var(--bakery-cream)]">
      {/* Header ringkas di HP */}
      <header className="md:hidden sticky top-0 z-20 bg-[var(--bakery-surface)] border-b-2 border-[var(--bakery-ink)] px-4 py-2.5 flex items-center justify-between gap-2">
        <div>
          <strong className="font-display text-xl font-bold block leading-none">
            Outlet Bakery
          </strong>
          <small className="text-[var(--mut)] text-[11px] flex items-center gap-1.5 mt-0.5">
            <span>{auth?.displayName ?? "Pemilik Outlet"}</span>
            <span>·</span>
            <span className="text-[var(--ok)] font-medium">● MySQL API</span>
          </small>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="ob-chip !min-h-[44px] !px-4 text-xs"
        >
          Keluar
        </button>
      </header>

      {/* Sidebar kiri untuk Laptop & Tablet */}
      <aside className="hidden md:flex md:w-[238px] shrink-0 bg-[var(--bakery-surface)] border-r-2 border-[var(--bakery-ink)] p-4 flex-col justify-between gap-4 md:sticky md:top-0 md:h-screen">
        <div className="space-y-4">
          <div className="pb-3.5 border-b border-[var(--line)]">
            <Link
              href="/pemilik"
              className="font-display text-[25px] font-bold text-[var(--ink)] no-underline block leading-tight"
            >
              Outlet Bakery
            </Link>
            <span className="block text-[13px] font-medium text-[var(--ink)] mt-1.5 truncate">
              {auth?.displayName ?? "Pemilik Outlet"}
            </span>
            {auth?.email && (
              <small className="block text-[11px] text-[var(--mut)] truncate">
                {auth.email}
              </small>
            )}
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ok)] mt-2">
              <span aria-hidden="true">●</span> Terhubung MySQL API
            </span>
          </div>

          <nav aria-label="Menu pemilik outlet" className="grid gap-1">
            {OWNER_NAV.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-[13px] font-semibold no-underline flex items-center gap-2.5 border-2 ${
                    isActive
                      ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] border-[var(--bakery-ink)] shadow-[2px_2px_0px_var(--bakery-ink)]"
                      : "text-[var(--bakery-ink)] border-transparent hover:bg-[var(--bakery-cream-soft)]"
                  }`}
                >
                  <span aria-hidden="true" className="text-sm opacity-80">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="ob-chip !min-h-[44px] w-full justify-center text-[13px]"
        >
          Keluar
        </button>
      </aside>

      {/* Area Konten */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 md:pb-10">
        <div className="max-w-[1160px] mx-auto">{children}</div>
      </main>

      {/* Tab Bar bawah untuk HP */}
      <nav
        aria-label="Navigasi bawah pemilik"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--card)] border-t border-[var(--line)] px-1.5 py-1.5 grid grid-cols-6 gap-1 pb-[calc(6px+env(safe-area-inset-bottom,0px))]"
      >
        {OWNER_NAV.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-[44px] rounded-xl text-[11px] font-medium no-underline flex flex-col items-center justify-center gap-0.5 ${
                isActive
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink)]"
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
