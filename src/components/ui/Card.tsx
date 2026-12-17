import React from "react";

export type CardTone = "surface" | "cream" | "primary" | "pastel" | "caramel";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  interactive?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
  children: React.ReactNode;
}

const TONE_CLASSES: Record<CardTone, string> = {
  surface: "bg-[var(--bakery-surface)] text-[var(--bakery-ink)]",
  cream: "bg-[var(--bakery-cream-soft)] text-[var(--bakery-ink)]",
  primary: "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)]",
  pastel: "bg-[var(--bakery-pastel)] text-[var(--bakery-pastel-ink)]",
  caramel: "bg-[var(--bakery-caramel)] text-[var(--bakery-caramel-ink)]",
};

const PADDING_CLASSES: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "",
  sm: "p-3.5",
  md: "p-5",
  lg: "p-6 sm:p-8",
};

export function Card({
  tone = "surface",
  interactive = false,
  padding = "md",
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        "rounded-[var(--bakery-radius-lg)] bakery-sticker",
        TONE_CLASSES[tone],
        PADDING_CLASSES[padding],
        interactive ? "bakery-sticker-hover" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
