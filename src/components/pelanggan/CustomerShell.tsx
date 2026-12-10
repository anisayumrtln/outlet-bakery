"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { OUTLET_CONFIG } from "@/config/outlet";
import { useBakery } from "@/context/BakeryContext";

const CUSTOMER_NAV = [
  { href: "/", label: "Beranda" },
  { href: "/menu", label: "Menu" },
  { href: "/pesan", label: "Keranjang & Checkout" },
  { href: "/pesanan-saya", label: "Pesanan saya" },
];

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, logout, onlineDraft } = useBakery();

  const cartCount = Object.values(onlineDraft.quantities).reduce(
    (sum, qty) => sum + (qty > 0 ? qty : 0),
    0
  );

  const handleLogout = async () => {
    await logout();
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="max-w-[1120px] w-full mx-auto px-5 pt-4 pb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/"
            className="font-display text-[28px] font-bold text-[var(--ink)] no-underline mr-auto tracking-tight"
          >
            {OUTLET_CONFIG.brandName}
          </Link>

          <nav
            aria-label="Navigasi pelanggan"
            className="flex gap-1.5 bg-[var(--line)] p-1 rounded-full overflow-x-auto max-w-full"
          >
            {CUSTOMER_NAV.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href === "/menu" && pathname.startsWith("/menu/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap no-underline transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink)] hover:bg-black/5"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.href === "/pesan" && cartCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--acc)] text-white tabular-nums">
                      {cartCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {auth ? (
            <div className="flex items-center gap-2">
              {auth.role === "cashier" || auth.role === "owner" ? (
                <Link
                  href={auth.role === "owner" ? "/pemilik" : "/kasir"}
                  className="ob-chip !py-2 !px-4 text-xs no-underline"
                >
                  Portal {auth.roleLabel}
                </Link>
              ) : (
                <span className="text-xs font-medium text-[var(--mut)] hidden sm:inline">
                  Halo, <strong className="text-[var(--ink)]">{auth.name}</strong>
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="ob-chip !py-2 !px-3.5 text-xs"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                href="/login?role=customer"
                className="ob-chip !py-2 !px-3.5 text-xs no-underline"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-full px-3.5 py-2 text-xs font-semibold bg-[var(--acc)] text-white no-underline whitespace-nowrap hover:opacity-95"
              >
                Daftar
              </Link>
              <Link
                href="/login?role=cashier"
                className="ob-chip !py-2 !px-3 text-xs no-underline"
              >
                Kasir
              </Link>
              <Link
                href="/login?role=owner"
                className="ob-chip !py-2 !px-3 text-xs no-underline"
              >
                Owner
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-[1120px] w-full mx-auto px-5 pb-12 flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--card)]/60">
        <div className="max-w-[1120px] w-full mx-auto px-5 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <Link
                href="/"
                className="font-display text-[26px] font-bold text-[var(--ink)] no-underline"
              >
                {OUTLET_CONFIG.brandName}
              </Link>
              <p className="text-[var(--mut)] text-[13px] mt-1.5 mb-0 max-w-[320px]">
                {OUTLET_CONFIG.tagline}
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {CUSTOMER_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-[13px] text-[var(--mut)] hover:text-[var(--ink)] no-underline"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[var(--line)] flex items-center justify-between gap-4 flex-wrap text-xs text-[var(--mut)]">
            <span>© 2026 {OUTLET_CONFIG.brandName}.</span>

            <div className="flex items-center gap-4">
              <Link
                href="/login?role=cashier"
                className="text-[var(--mut)] hover:text-[var(--ink)] underline"
              >
                Login Kasir
              </Link>
              <Link
                href="/login?role=owner"
                className="text-[var(--mut)] hover:text-[var(--ink)] underline"
              >
                Login Owner
              </Link>
              <a
                href={`https://wa.me/${OUTLET_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat WhatsApp Outlet Bakery"
                title="Hubungi lewat WhatsApp"
                className="w-9 h-9 rounded-full bg-[#25D366] text-white grid place-items-center shadow-sm hover:opacity-90 transition-opacity"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 fill-current"
                  aria-hidden="true"
                >
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.12c-.24.67-1.39 1.28-1.93 1.36-.49.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.91-1.25-4.81-4.18-4.96-4.38-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.78-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.51-.1.19-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.05 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.19.74-.86.94-1.16.19-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.37z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
