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
        "surface-card p-6",
        interactive && "surface-card-interactive",
        className
      )}
    >
      {children}
    </div>
  );
}
