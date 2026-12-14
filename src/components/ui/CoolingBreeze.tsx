"use client";

import { useEffect, useRef } from "react";
import { ORIGINAL_TOUR } from "@/components/cinematic/tourFrames";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";

function smooth(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

// Follow the outlet as the camera pulls back over the last 20 tour frames.
// The mobile player can fit the whole view or fill the screen.
function outlet(tour: HTMLCanvasElement, frame: number) {
  const box = tour.getBoundingClientRect();
  const style = getComputedStyle(tour);
  const width = (style.objectFit === "contain" ? Math.min : Math.max)(box.width, box.height * 16 / 9);
  const height = width * 9 / 16;
  const zoom = smooth((frame - 281) / 20);
  const alignment = parseFloat(style.objectPosition.split(" ")[1]) / 100;
  return {
    x: box.left + box.width / 2 - width * (0.077 + 0.02 * zoom),
    y: box.top + (box.height - height) * alignment + height * 0.42,
    spread: width * (0.17 - 0.045 * zoom),
  };
}

export default function CoolingBreeze() {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || reduced) return;

    const home = document.querySelector<HTMLElement>("#home[data-static]");
    const getTour = () => home?.querySelector<HTMLCanvasElement>("[data-showroom-visual] > canvas");
    let tour = getTour();
    let animation = 0;
    let last = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio, 1.25, 1200 / Math.max(width, height));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const draw = (now: number) => {
      animation = 0;
      if (document.hidden) return;
      const bottom = home?.getBoundingClientRect().bottom ?? 0;
      const frame = Number(tour?.dataset.frame || 0);
      const onTour = bottom > 0;
      // Cycles already rendered the airflow. Hand it over to the animated
      // gutters only as the sticky showroom leaves the viewport.
      // Only the original edition ends with the outlet in view. The new
      // camera returns to the lounge and has no outlet to track here.
      const original = home?.dataset.take === ORIGINAL_TOUR;
      const strength = !onTour ? 1 : original
        ? smooth((height - bottom) / (height * .19)) * smooth((frame - 281) / 16) : 0;
      if (!strength || (onTour && tour?.parentElement?.dataset.mode === "live")) {
        ctx.clearRect(0, 0, width, height);
        return;
      }
      schedule();
      if (now - last < 1000 / 32) return;
      last = now;
      ctx.clearRect(0, 0, width, height);
      const origin = onTour && tour ? outlet(tour, frame) : null;
      const top = origin?.y ?? -height;
      const time = now / 1000;
      // Tuck the stream into the page gutters before it reaches the copy.
      const margin = Math.min(width * 0.022, 31);
      const scroll = window.scrollY;
      const length = Math.min(height * 0.57, width * 0.64);
      const strands = width < 768 ? 5 : 8;
      const mist = ctx.createLinearGradient(0, top, 0, top + length);
      mist.addColorStop(0, "rgba(148,232,255,0)");
      mist.addColorStop(0.32, "#92e6fc");
      mist.addColorStop(1, "#45bde9");
      ctx.strokeStyle = mist;
      ctx.lineCap = "round";

      for (const side of [-1, 1]) {
        for (let i = 0; i < strands; i++) {
          const lane = i / (strands - 1);
          const path = new Path2D();
          for (let y = Math.max(-32, top); y <= height + 24; y += 12) {
            const phase = (y + scroll * 0.42) / 138 - time * 0.68 + side * 1.8;
            const wave = Math.sin(phase + lane * 1.3) * 0.46
              + Math.sin(phase * 0.55 + time * 0.27 + lane * 3) * 0.58;
            const flare = smooth((bottom - y) / (height * 0.26));
            const inset = margin * (1 + flare * 1.5) * (0.25 + lane + wave * 0.72);
            const edge = side < 0 ? inset : width - inset;
            const start = origin ? origin.x + side * origin.spread * (0.94 - lane * 0.8) : edge;
            const blend = smooth((y - top) / length);
            path.lineTo(start + (edge - start) * blend, y);
          }
          // Soft overlapping wisps with a brighter current travelling down each one.
          ctx.setLineDash([]);
          ctx.globalAlpha = strength * 0.026;
          ctx.lineWidth = margin * 0.88;
          ctx.stroke(path);
          ctx.globalAlpha = strength * (0.1 + 0.055 * Math.sin(time + i));
          ctx.lineWidth = 1.2;
          ctx.stroke(path);
          ctx.setLineDash([56 + lane * 70, 420]);
          ctx.lineDashOffset = i * 137 - time * (62 + lane * 28);
          ctx.globalAlpha = strength * 0.22;
          ctx.lineWidth = 1.6;
          ctx.stroke(path);
          ctx.setLineDash([]);
        }
      }
    };

    function schedule() {
      if (!animation && !document.hidden) animation = requestAnimationFrame(draw);
    }
    // Avoid clearing a full-viewport canvas on every frame of the tour.
    let active = false;
    const checkOutlet = () => {
      const next = !home || (Number(tour?.dataset.frame || 0) > 281 &&
        home.getBoundingClientRect().bottom < (home.dataset.take === ORIGINAL_TOUR ? height : 1));
      if (active || next) schedule();
      active = next;
    };
    const observer = new MutationObserver(checkOutlet);
    const bind = () => {
      observer.disconnect();
      tour = getTour();
      if (tour) observer.observe(tour, { attributes: true, attributeFilter: ["data-frame"] });
      if (tour?.parentElement) observer.observe(tour.parentElement, { attributes: true, attributeFilter: ["data-mode"] });
      checkOutlet();
    };
    const edition = new MutationObserver(bind);
    if (home) edition.observe(home, { attributes: true, attributeFilter: ["data-take"] });
    bind();
    const sizing = new ResizeObserver(() => { resize(); schedule(); });
    sizing.observe(canvas);
    window.addEventListener("scroll", checkOutlet, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      sizing.disconnect();
      edition.disconnect();
      window.removeEventListener("scroll", checkOutlet);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [pathname, reduced]);

  if (reduced || pathname === "/showroom-review") return null;
  return <canvas ref={ref} data-cooling-breeze aria-hidden="true"
    className="pointer-events-none fixed inset-0 z-[5] h-full w-full motion-reduce:hidden print:hidden" />;
}
