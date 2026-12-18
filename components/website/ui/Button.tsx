"use client";

import Link from "next/link";
import { type ReactNode } from "react";

type ButtonProps = {
  children: ReactNode;
  href?: string;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary";
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
};

export default function Button({
  children,
  href,
  type = "button",
  variant = "primary",
  className = "",
  disabled = false,
  onClick,
}: ButtonProps) {
  const baseStyles =
    "relative inline-flex items-center justify-center overflow-hidden rounded-xl px-5 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

  const variantStyles =
    variant === "primary"
      ? "lp-metal-gold lp-shine text-ink shadow-[0_12px_30px_-12px_rgba(208,146,42,0.75)] hover:shadow-[0_16px_36px_-12px_rgba(208,146,42,0.9)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#875512]"
      : "border border-[#082B4D] text-[#082B4D] hover:bg-[#082B4D] hover:text-[#F2CC70]";

  const classes = `${baseStyles} ${variantStyles} ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
