"use client";

import { useBakery } from "@/context/BakeryContext";

export function Toast() {
  const { toastMessage } = useBakery();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] -translate-x-1/2 bg-[var(--ink)] text-[var(--bg)] px-5 py-2.5 rounded-full shadow-lg z-50 text-sm font-medium"
    >
      {toastMessage}
    </div>
  );
}
