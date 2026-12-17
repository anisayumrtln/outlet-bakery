import React from "react";

interface MarqueeProps {
  items: string[];
  className?: string;
}

export function Marquee({ items, className = "" }: MarqueeProps) {
  const rendered = [...items, ...items];

  return (
    <div
      className={[
        "bakery-marquee-wrap overflow-hidden border-y-2 border-[var(--bakery-ink)]",
        "bg-[var(--bakery-caramel)] text-[var(--bakery-caramel-ink)] py-3 select-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Sorotan Outlet Bakery"
    >
      <div className="bakery-marquee-track gap-6 px-4">
        {rendered.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            aria-hidden={idx >= items.length}
            className="inline-flex items-center gap-5 bakery-kicker whitespace-nowrap"
          >
            <span>{item}</span>
            <span aria-hidden="true" className="text-[var(--bakery-pastel)] text-sm">
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
