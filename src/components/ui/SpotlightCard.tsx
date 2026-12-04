"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export default function SpotlightCard({
  children,
  className,
  interactive = false,
}: SpotlightCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-soft-silver bg-white/90",
        interactive && "card-hover",
        className
      )}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
