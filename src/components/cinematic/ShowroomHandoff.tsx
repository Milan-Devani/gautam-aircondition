"use client";

import { type MouseEvent, type ReactNode } from "react";
import { ArrowDown } from "lucide-react";
import { useSmoothScroll } from "@/components/ui/SmoothScrollProvider";

export default function ShowroomHandoff({ className, children }: { className: string; children: ReactNode }) {
  const smoothScroll = useSmoothScroll();

  const continueToAbout = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const about = document.getElementById("about");
    if (!about) return;

    event.preventDefault();
    if (window.location.hash !== "#about") window.history.pushState(null, "", "#about");
    const lenis = smoothScroll?.current;
    if (lenis) {
      const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = Number.parseFloat(getComputedStyle(about).scrollMarginTop) || 0;
      const target = window.scrollY + about.getBoundingClientRect().top - padding - margin;
      lenis.scrollTo(target, { immediate: true, force: true });
    } else {
      about.scrollIntoView({ behavior: "instant" });
    }
    about.focus({ preventScroll: true });
  };

  return (
    <div className={className}>
      <a href="#about" onClick={continueToAbout}>{children} <ArrowDown size={18} aria-hidden="true" /></a>
    </div>
  );
}
