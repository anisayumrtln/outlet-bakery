"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useBakery } from "@/context/BakeryContext";
import { isSameLocalDate } from "@/lib/format";

const CASHIER_NAV = [
  { href: "/kasir", label: "Kasir", shortLabel: "Kasir", icon: "⊞" },
  {
    href: "/kasir/pesanan",
    label: "Pesanan hari ini",
    shortLabel: "Pesanan",
    icon: "☰",
  },
  {
    href: "/kasir/rekap",
    label: "Rekap harian",
    shortLabel: "Rekap",
    icon: "◷",
  },
];

export function CashierShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { auth, logout, staffOrders } = useBakery();
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => {
      setNowDate(new Date());
    };

    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  const clockText = nowDate
    ? `${nowDate
        .toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })
        .replace(".", ":")} WIB`
    : "--:--";

  const unprocessedOnlineCount = nowDate
    ? staffOrders.filter(
        (order) =>
          order.source === "online" &&
          order.status === "received" &&
          isSameLocalDate(order.created_at, nowDate)
      ).length
    : 0;

  const handleLogout = async () => {
    await logout();
    router.push("/login?role=cashier");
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
          <small className="text-[var(--mut)] text-[11px]">
            {auth?.displayName ?? "Kasir"} ·{" "}
            <span className="tabular-nums">{clockText}</span>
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

      {/* Sidebar tipis di kiri untuk Tablet & Laptop */}
      <aside className="hidden md:flex md:w-[216px] shrink-0 bg-[var(--bakery-surface)] border-r-2 border-[var(--bakery-ink)] p-3.5 flex-col justify-between gap-4 md:sticky md:top-0 md:h-screen">
        <div className="space-y-4">
          <div className="pb-3 border-b border-[var(--line)]">
            <Link
              href="/kasir"
              className="font-display text-[24px] font-bold text-[var(--ink)] no-underline block leading-tight"
            >
              Outlet Bakery
            </Link>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink)] truncate">
                {auth?.displayName ?? "Kasir Outlet"}
              </span>
              <span className="text-xs font-semibold tabular-nums text-[var(--acc)]">
                {clockText}
              </span>
            </div>
            {auth?.email && (
              <small className="text-[11px] text-[var(--mut)] block truncate mt-0.5">
                {auth.email}
              </small>
            )}
          </div>

          <nav aria-label="Menu kasir" className="grid gap-1.5">
            {CASHIER_NAV.map((item) => {
              const isActive = pathname === item.href;
              const isOrders = item.href === "/kasir/pesanan";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-[13px] font-semibold no-underline flex items-center justify-between gap-2 border-2 ${
                    isActive
                      ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] border-[var(--bakery-ink)] shadow-[2px_2px_0px_var(--bakery-ink)]"
                      : "text-[var(--bakery-ink)] border-transparent hover:bg-[var(--bakery-cream-soft)]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="text-sm opacity-80">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {isOrders && unprocessedOnlineCount > 0 && (
                    <span
                      className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--acc)] text-white text-[11px] font-semibold grid place-items-center tabular-nums"
                      aria-label={`${unprocessedOnlineCount} pesanan online baru`}
                    >
                      {unprocessedOnlineCount}
                    </span>
                  )}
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

      {/* Area Konten Utama */}
      <main className="flex-1 min-w-0 p-3.5 sm:p-4 lg:p-5 pb-24 md:pb-6">
        {children}
      </main>

      {/* Tab Bar bawah untuk HP */}
      <nav
        aria-label="Navigasi bawah kasir"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--card)] border-t border-[var(--line)] px-2 py-1.5 grid grid-cols-3 gap-1 pb-[calc(6px+env(safe-area-inset-bottom,0px))]"
      >
        {CASHIER_NAV.map((item) => {
          const isActive = pathname === item.href;
          const isOrders = item.href === "/kasir/pesanan";
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-h-[44px] rounded-xl text-xs font-medium no-underline flex items-center justify-center gap-1.5 relative ${
                isActive
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "text-[var(--ink)]"
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.shortLabel}</span>
              {isOrders && unprocessedOnlineCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--acc)] text-white text-[10px] font-bold grid place-items-center tabular-nums">
                  {unprocessedOnlineCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
