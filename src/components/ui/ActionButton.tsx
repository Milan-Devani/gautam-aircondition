"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface ActionButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  variant?: "primary" | "secondary" | "outline" | "dark";
  className?: string;
  ariaLabel?: string;
  external?: boolean;
}

export default function ActionButton({
  children,
  href,
  onClick,
  type = "button",
  disabled = false,
  variant = "primary",
  className,
  ariaLabel,
  external = false,
}: ActionButtonProps) {
  const variantStyles = {
    primary:
      "bg-electric-blue text-deep-navy font-semibold hover:bg-[#52c8fa] shadow-glow-blue",
    secondary:
      "bg-white/12 text-white border border-white/25 backdrop-blur-md hover:bg-white/20",
    outline:
      "border border-deep-navy/20 bg-white text-deep-navy hover:border-electric-blue hover:bg-ice-blue/40",
    dark: "bg-deep-navy text-white hover:bg-[#0c2b52] shadow-glass",
  }[variant];

  const sharedClasses = cn(
    "button-feedback inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm md:text-base font-medium disabled:opacity-50 disabled:pointer-events-none",
    variantStyles,
    className
  );

  if (href) {
    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          className={sharedClasses}
        >
          {children}
        </a>
      );
    }

    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        className={sharedClasses}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={sharedClasses}
    >
      {children}
    </button>
  );
}
