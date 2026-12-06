"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OUTLET_CONFIG } from "@/config/outlet";

const CUSTOMER_NAV = [
  { href: "/", label: "Beranda" },
  { href: "/menu", label: "Menu" },
  { href: "/pesan", label: "Pesan online" },
  { href: "/pesanan-saya", label: "Pesanan saya" },
];

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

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
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap no-underline transition-colors ${
                    isActive
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink)] hover:bg-black/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/pesan"
            className="rounded-full px-5 py-2.5 text-[13px] font-semibold bg-[var(--acc)] text-white no-underline whitespace-nowrap hover:opacity-95"
          >
            Pesan sekarang
          </Link>
        </div>
      </header>

      <main className="max-w-[1120px] w-full mx-auto px-5 pb-12 flex-1">
        {children}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--card)]/60">
        <div className="max-w-[1120px] w-full mx-auto px-5 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <Link
                href="/"
                className="font-display text-[26px] font-bold text-[var(--ink)] no-underline"
              >
                {OUTLET_CONFIG.brandName}
              </Link>
              <p className="text-[var(--mut)] text-[13px] mt-2 mb-0 max-w-[280px]">
                {OUTLET_CONFIG.tagline}
              </p>
            </div>

            <div>
              <strong className="block text-[13px] mb-2.5">Navigasi</strong>
              <ul className="list-none m-0 p-0 space-y-1.5 text-[13px]">
                {CUSTOMER_NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[var(--mut)] hover:text-[var(--ink)] no-underline"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <strong className="block text-[13px] mb-2.5">Kontak outlet</strong>
              <ul className="list-none m-0 p-0 space-y-1.5 text-[13px] text-[var(--mut)]">
                <li>{OUTLET_CONFIG.address}</li>
                <li>{OUTLET_CONFIG.openingHours}</li>
                <li>
                  WhatsApp:{" "}
                  <a
                    href={`https://wa.me/${OUTLET_CONFIG.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--acc)] underline"
                  >
                    {OUTLET_CONFIG.whatsappDisplay}
                  </a>
                </li>
                <li>
                  Instagram:{" "}
                  <a
                    href={OUTLET_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--acc)] underline"
                  >
                    {OUTLET_CONFIG.instagramHandle}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[var(--line)] flex items-center justify-between gap-3 flex-wrap text-xs text-[var(--mut)]">
            <span>
              © 2026 {OUTLET_CONFIG.brandName}.
            </span>
            <Link
              href="/login"
              className="text-[var(--mut)] hover:text-[var(--ink)] underline"
            >
              Login staf
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
