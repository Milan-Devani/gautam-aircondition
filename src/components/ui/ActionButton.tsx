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
  const variantClass =
    variant === "secondary" || variant === "outline"
      ? "btn-secondary"
      : "btn-primary";

  const sharedClasses = cn(variantClass, className);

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
      <Link href={href} aria-label={ariaLabel} className={sharedClasses}>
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
