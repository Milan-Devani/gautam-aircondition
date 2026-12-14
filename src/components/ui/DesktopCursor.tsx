"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Subtle precision ring cursor shown only on desktop fine-pointer devices
 * when prefers-reduced-motion is disabled. Uses transform-only updates.
 */
export default function DesktopCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || reducedMotion || typeof window === "undefined") return;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let visible = false;
    let enlarged = false;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const el = e.target as HTMLElement | null;
      enlarged = Boolean(el?.closest("a, button, summary, select, input, textarea"));
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = "0";
    };

    const tick = () => {
      rafId = 0;
      if (document.hidden || !visible) return;

      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      const scale = enlarged ? 1.45 : 1;
      ring.style.opacity = visible ? "0.7" : "0";
      ring.style.transform = `translate3d(${currentX - 14}px, ${currentY - 14}px, 0) scale(${scale})`;
      if (Math.abs(currentX - targetX) + Math.abs(currentY - targetY) > .25)
        rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[80] hidden md:block h-7 w-7 rounded-full border border-accent opacity-0 transition-opacity duration-150"
      style={{ transform: "translate3d(-100px, -100px, 0)" }}
    />
  );
}
