"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface AnimatedCounterProps {
  value: string;
  duration?: number;
  delay?: number;
}

function parseMetric(raw: string): {
  prefix: string;
  target: number;
  suffix: string;
  useGrouping: boolean;
} | null {
  const match = raw.trim().match(/^([^\d]*)(\d[\d,]*)(.*)$/);
  if (!match) return null;
  const [, prefix, numPart, suffix] = match;
  const target = Number(numPart.replace(/,/g, ""));
  if (!Number.isFinite(target)) return null;
  return {
    prefix,
    target,
    suffix,
    useGrouping: numPart.includes(","),
  };
}

/**
 * Scroll-triggered count-up number animation.
 * Preserves full target value in SSR HTML and for reduced-motion / screen-reader users.
 */
export default function AnimatedCounter({
  value,
  duration = 1.35,
  delay = 0,
}: AnimatedCounterProps) {
  const displayRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = displayRef.current;
    if (!el) return;

    const parsed = parseMetric(value);
    if (!parsed) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      el.textContent = value;
      return;
    }

    const { prefix, target, suffix, useGrouping } = parsed;
    const formatNum = (n: number) => {
      const rounded = Math.round(n);
      return `${prefix}${useGrouping ? rounded.toLocaleString("en-US") : rounded}${suffix}`;
    };

    // Start display at 0 cleanly before the counter enters viewport
    el.textContent = formatNum(0);

    let hasStarted = false;
    let ctx: gsap.Context | null = null;

    const startTween = () => {
      if (hasStarted) return;
      hasStarted = true;
      const counter = { current: 0 };
      ctx = gsap.context(() => {
        gsap.to(counter, {
          current: target,
          duration,
          delay,
          ease: "power3.out",
          onUpdate: () => {
            if (displayRef.current) {
              displayRef.current.textContent = formatNum(counter.current);
            }
          },
          onComplete: () => {
            if (displayRef.current) {
              displayRef.current.textContent = value;
            }
          },
        });
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      startTween();
      return () => ctx?.revert();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startTween();
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      ctx?.revert();
    };
  }, [value, duration, delay]);

  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={displayRef} aria-hidden="true">
        {value}
      </span>
    </>
  );
}
