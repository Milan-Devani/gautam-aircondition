"use client";

import { useEffect, type RefObject } from "react";
import { FRAME_COUNT } from "./tourFrames";

// Both players use the sticky stage's actual travel. Measure on resize only,
// including mobile browser chrome changes and rotation.
function travel(track: HTMLElement) {
  return Math.max(1, track.offsetHeight - (track.querySelector<HTMLElement>("[data-showroom-stage]")?.offsetHeight ?? innerHeight));
}

export function seekFrame(track: HTMLElement | null, index: number) {
  if (!track) return;
  const origin = track.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: origin + travel(track) * index / (FRAME_COUNT - 1), behavior: "instant" });
}

export function useTourScroll(track: RefObject<HTMLElement>, reduced: boolean, update: (p: number) => void) {
  useEffect(() => {
    const element = track.current;
    if (!element || reduced) return;
    let origin = 0;
    let length = 1;
    let last = -1;
    function scroll() {
      const position = Math.min(1, Math.max(0, (window.scrollY - origin) / length));
      if (position !== last) update(last = position);
    }
    const measure = () => {
      length = travel(element);
      origin = element.getBoundingClientRect().top + window.scrollY;
      scroll();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const stage = element.querySelector("[data-showroom-stage]");
    if (stage) observer.observe(stage);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("pageshow", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pageshow", measure);
    };
  }, [track, reduced, update]);
}
