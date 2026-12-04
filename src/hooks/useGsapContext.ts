"use client";

import { useEffect, useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface UseGsapContextOptions {
  scope?: RefObject<HTMLElement | null>;
  dependencies?: unknown[];
  respectReducedMotion?: boolean;
}

/**
 * GSAP Context hook providing automatic cleanup for animations and ScrollTriggers.
 */
export function useGsapContext(
  callback: (context: gsap.Context, utils: { prefersReducedMotion: boolean }) => void,
  options: UseGsapContextOptions = {}
) {
  const { scope, dependencies = [], respectReducedMotion = true } = options;

  useIsomorphicLayoutEffect(() => {
    const prefersReducedMotion =
      respectReducedMotion &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context((self) => {
      callback(self, { prefersReducedMotion });
    }, scope?.current ?? undefined);

    return () => {
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
}
