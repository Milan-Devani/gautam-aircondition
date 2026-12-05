"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import ActionButton from "@/components/ui/ActionButton";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface MagneticButtonProps {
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

/**
 * Restrained desktop magnetic wrapper around ActionButton (±5px transform-only pull).
 */
export default function MagneticButton({
  children,
  ...rest
}: MagneticButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse" || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    wrapRef.current.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const handleLeave = () => {
    if (!wrapRef.current) return;
    wrapRef.current.style.transform = "translate3d(0, 0, 0)";
  };

  return (
    <div
      ref={wrapRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="inline-block transition-transform duration-150 ease-out"
    >
      <ActionButton {...rest}>{children}</ActionButton>
    </div>
  );
}
