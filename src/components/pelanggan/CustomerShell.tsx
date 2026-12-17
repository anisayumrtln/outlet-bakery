"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BagIcon, BreadLogoIcon } from "@/components/ui/BakeryDoodles";
import { Button } from "@/components/ui/Button";
import { OUTLET_CONFIG } from "@/config/outlet";
import { useBakery } from "@/context/BakeryContext";

export function CustomerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, logout, onlineDraft } = useBakery();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const cartCount = Object.values(onlineDraft.quantities).reduce(
    (sum, qty) => sum + (qty > 0 ? qty : 0),
    0
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navItems = [
    { href: "/", label: "Beranda" },
    { href: "/menu", label: "Menu" },
    { href: "/pesan", label: "Keranjang & Checkout", isCart: true },
    ...(auth ? [{ href: "/pesanan-saya", label: "Pesanan saya" }] : []),
  ];

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    await logout();
    router.refresh();
  };

  return (
    <div className="bakery-theme min-h-screen flex flex-col overflow-x-hidden">
      {/* Navbar Sticky Krem Hangat */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--bakery-ink)] bg-[var(--bakery-cream)]">
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-3">
          {/* Logo Kiri */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-[26px] sm:text-[28px] font-bold text-[var(--bakery-ink)] no-underline tracking-tight shrink-0"
          >
            <BreadLogoIcon className="w-7 h-7" />
            <span>{OUTLET_CONFIG.brandName}</span>
          </Link>

          {/* Navigasi Desktop */}
          <nav
            aria-label="Navigasi pelanggan"
            className="hidden lg:flex items-center gap-1.5"
          >
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href === "/menu" && pathname.startsWith("/menu/"));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "min-h-[44px] px-3.5 py-2 rounded-full inline-flex items-center gap-2 no-underline bakery-kicker transition-colors",
                    isActive
                      ? "bg-[var(--bakery-pastel)] text-[var(--bakery-ink)] border-2 border-[var(--bakery-ink)] shadow-[2px_2px_0px_var(--bakery-ink)]"
                      : "text-[var(--bakery-ink)] border-2 border-transparent hover:bg-[var(--bakery-cream-soft)]",
                  ].join(" ")}
                >
                  {item.isCart && <BagIcon className="w-4 h-4 shrink-0" />}
                  <span>{item.label}</span>
                  {item.isCart && cartCount > 0 && (
                    <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--bakery-caramel)] text-[var(--bakery-caramel-ink)] text-[11px] font-bold grid place-items-center tabular-nums border border-[var(--bakery-ink)]">
                      {cartCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Aksi Kanan Desktop + Keranjang Ringkas Tablet/Mobile */}
          <div className="flex items-center gap-2">
            <Link
              href="/pesan"
              aria-label={`Keranjang dan checkout, ${cartCount} item`}
              className="lg:hidden min-w-[44px] min-h-[44px] px-3 rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] inline-flex items-center justify-center gap-1.5 no-underline shadow-[2px_2px_0px_var(--bakery-ink)]"
            >
              <BagIcon className="w-4 h-4" />
              <span className="text-xs font-bold tabular-nums">{cartCount}</span>
            </Link>

            {auth ? (
              <div className="relative hidden md:block" ref={dropdownRef}>
                <button
                  type="button"
                  aria-expanded={userDropdownOpen}
                  aria-haspopup="menu"
                  onClick={() => setUserDropdownOpen((v) => !v)}
                  className="min-h-[44px] px-4 py-2 rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] font-semibold text-xs inline-flex items-center gap-2 cursor-pointer bakery-sticker-sm bakery-sticker-hover"
                >
                  <span className="w-2 h-2 rounded-full bg-[var(--bakery-primary)]" />
                  <span className="max-w-[140px] truncate">{auth.name}</span>
                  <span aria-hidden="true" className="text-[10px]">
                    ▾
                  </span>
                </button>

                {userDropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 rounded-[18px] bg-[var(--bakery-surface)] p-2 bakery-sticker z-40 grid gap-1"
                  >
                    <div className="px-3 py-1.5 border-b border-[var(--bakery-ink)]/15">
                      <span className="block text-xs font-bold truncate">
                        {auth.name}
                      </span>
                      <span className="block text-[11px] text-[var(--bakery-muted)] truncate">
                        {auth.email}
                      </span>
                    </div>
                    <Link
                      href="/pesanan-saya"
                      role="menuitem"
                      onClick={() => setUserDropdownOpen(false)}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[var(--bakery-ink)] no-underline flex items-center hover:bg-[var(--bakery-cream-soft)]"
                    >
                      Pesanan saya
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold text-[var(--bakery-danger-ink)] bg-transparent border-0 text-left cursor-pointer hover:bg-[var(--bakery-danger-bg)]"
                    >
                      Keluar
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button href="/login?role=customer" variant="outline" size="sm">
                  Masuk
                </Button>
                <Button href="/register" variant="primary" size="sm">
                  Daftar
                </Button>
              </div>
            )}

            {/* Hamburger Mobile */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-customer-menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] grid place-items-center cursor-pointer shadow-[2px_2px_0px_var(--bakery-ink)]"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileMenuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Drawer Menu Mobile */}
        {mobileMenuOpen && (
          <div
            id="mobile-customer-menu"
            className="lg:hidden border-t-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] px-4 py-4 space-y-2"
          >
            <nav aria-label="Navigasi mobile" className="grid gap-1.5">
              {navItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href === "/menu" && pathname.startsWith("/menu/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={[
                      "min-h-[44px] px-4 py-2.5 rounded-2xl flex items-center justify-between no-underline bakery-kicker border-2",
                      isActive
                        ? "bg-[var(--bakery-pastel)] border-[var(--bakery-ink)] text-[var(--bakery-ink)]"
                        : "bg-[var(--bakery-cream)] border-transparent text-[var(--bakery-ink)]",
                    ].join(" ")}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.isCart && <BagIcon className="w-4 h-4" />}
                      {item.label}
                    </span>
                    {item.isCart && (
                      <span className="px-2 py-0.5 rounded-full bg-[var(--bakery-caramel)] text-[var(--bakery-caramel-ink)] text-[11px] font-bold tabular-nums">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[var(--bakery-ink)]/15 flex items-center gap-2 flex-wrap">
              {auth ? (
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">
                    Masuk sebagai {auth.name}
                  </span>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Keluar
                  </Button>
                </div>
              ) : (
                <>
                  <Button
                    href="/login?role=customer"
                    variant="outline"
                    size="sm"
                    fullWidth
                    className="flex-1"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Masuk
                  </Button>
                  <Button
                    href="/register"
                    variant="primary"
                    size="sm"
                    fullWidth
                    className="flex-1"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Daftar
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Konten Utama (full-bleed agar hero, marquee, dan pola latar penuh layar) */}
      <main className="w-full flex-1">
        {children}
      </main>

      {/* Footer Hijau Tua Solid (#1F5C45) */}
      <footer className="bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] border-t-2 border-[var(--bakery-ink)]">
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 font-display text-[28px] font-bold text-[var(--bakery-primary-ink)] no-underline"
              >
                <BreadLogoIcon className="w-7 h-7 text-[var(--bakery-ink)]" />
                <span>{OUTLET_CONFIG.brandName}</span>
              </Link>
              <p className="text-[var(--bakery-primary-ink)]/85 text-sm m-0 max-w-[360px]">
                {OUTLET_CONFIG.tagline}
              </p>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="flex items-center gap-4 flex-wrap"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="bakery-kicker text-[var(--bakery-primary-ink)]/90 hover:text-[var(--bakery-pastel)] no-underline py-2"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-8 pt-5 border-t border-white/20 flex items-center justify-between gap-4 flex-wrap text-xs text-[var(--bakery-primary-ink)]/85">
            <span>© 2026 {OUTLET_CONFIG.brandName}.</span>

            <div className="flex items-center gap-4">
              <Link
                href="/login?role=cashier"
                className="text-[var(--bakery-primary-ink)]/80 hover:text-[var(--bakery-primary-ink)] underline py-2"
              >
                Login Kasir
              </Link>
              <Link
                href="/login?role=owner"
                className="text-[var(--bakery-primary-ink)]/80 hover:text-[var(--bakery-primary-ink)] underline py-2"
              >
                Login Owner
              </Link>
              <a
                href={`https://wa.me/${OUTLET_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat WhatsApp Outlet Bakery"
                title="Hubungi lewat WhatsApp"
                className="w-11 h-11 rounded-full bg-[var(--bakery-pastel)] text-[var(--bakery-ink)] border-2 border-[var(--bakery-ink)] shadow-[2px_2px_0px_var(--bakery-ink)] grid place-items-center hover:-translate-y-0.5 transition-transform"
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
