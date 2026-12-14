"use client";

import { createContext, useContext, useEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { useReducedMotion } from "@/hooks/useReducedMotion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const ScrollContext = createContext<MutableRefObject<Lenis | null> | null>(null);

export function useSmoothScroll() {
  return useContext(ScrollContext);
}

/**
 * Coordinates Lenis smooth scrolling cleanly with GSAP ScrollTrigger.
 * Disables smoothing automatically when prefers-reduced-motion is enabled.
 */
export default function SmoothScrollProvider({
  children,
}: {
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const path = usePathname();
  const nativeTour = path === "/" || path === "/showroom-review";
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Let the compositor handle wheel inertia, trackpad reversals and touch.
    // Even smoothWheel:false would install non-passive wheel/touch listeners.
    if (reducedMotion || nativeTour) return;

    const lenis = new Lenis({
      lerp: 0.19,
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.refresh();

    return () => {
      lenisRef.current = null;
      lenis.off("scroll", ScrollTrigger.update);
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
    };
  }, [reducedMotion, nativeTour]);

  return <ScrollContext.Provider value={lenisRef}>{children}</ScrollContext.Provider>;
}
