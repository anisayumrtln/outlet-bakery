import React from "react";

interface PillProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: React.ReactNode;
}

export function Pill({
  active = false,
  className = "",
  children,
  type = "button",
  ...rest
}: PillProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={[
        "min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold cursor-pointer",
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
        "border-2 border-[var(--bakery-ink)] transition-transform duration-150",
        "disabled:opacity-45 disabled:cursor-not-allowed",
        active
          ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] shadow-[var(--bakery-shadow-sm)]"
          : "bg-[var(--bakery-surface)] text-[var(--bakery-ink)] hover:bg-[var(--bakery-pastel)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
}
