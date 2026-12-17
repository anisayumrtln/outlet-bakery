import React from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "caramel" | "outline" | "pastel" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
}

type ButtonAsButton = BaseProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsLink = BaseProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] bakery-sticker-sm bakery-sticker-hover",
  caramel:
    "bg-[var(--bakery-caramel)] text-[var(--bakery-caramel-ink)] bakery-sticker-sm bakery-sticker-hover",
  pastel:
    "bg-[var(--bakery-pastel)] text-[var(--bakery-pastel-ink)] bakery-sticker-sm bakery-sticker-hover",
  outline:
    "bg-[var(--bakery-surface)] text-[var(--bakery-ink)] bakery-sticker-sm bakery-sticker-hover",
  ghost:
    "bg-transparent text-[var(--bakery-ink)] border-2 border-transparent hover:bg-[var(--bakery-cream-soft)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-4 py-2 text-xs",
  md: "min-h-[46px] px-5 py-2.5 text-sm",
  lg: "min-h-[50px] px-7 py-3 text-sm sm:text-base",
};

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    fullWidth = false,
    className = "",
    children,
    ...rest
  } = props;

  const classes = [
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold no-underline cursor-pointer select-none whitespace-nowrap",
    "disabled:opacity-45 disabled:cursor-not-allowed",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if ("href" in props && props.href !== undefined) {
    const { href, ...anchorProps } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement> & {
      href: string;
    };
    return (
      <Link href={href} className={classes} {...anchorProps}>
        {children}
      </Link>
    );
  }

  const buttonProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type={buttonProps.type ?? "button"}
      className={classes}
      {...buttonProps}
    >
      {children}
    </button>
  );
}
