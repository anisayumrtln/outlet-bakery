import React from "react";

export type BadgeTone = "primary" | "pastel" | "caramel" | "danger" | "neutral";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: React.ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary: "bg-[var(--bakery-ok-bg)] text-[var(--bakery-ok-ink)]",
  pastel: "bg-[var(--bakery-pastel)] text-[var(--bakery-pastel-ink)]",
  caramel: "bg-[var(--bakery-caramel-soft)] text-[var(--bakery-ink)]",
  danger: "bg-[var(--bakery-danger-bg)] text-[var(--bakery-danger-ink)]",
  neutral: "bg-[var(--bakery-cream-soft)] text-[var(--bakery-ink)]",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold",
        "border-[1.5px] border-[var(--bakery-ink)] leading-none whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </span>
  );
}
