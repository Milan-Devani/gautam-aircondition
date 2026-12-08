"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { gsap } from "gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface RibbonSeed {
  xFrac: number;
  amplitude: number;
  freq: number;
  alpha: number;
  width: number;
}

interface StreamParticle {
  t: number;
  laneIndex: number;
  speed: number;
  size: number;
  jitter: number;
}

// Multi-lane cool laminar airflow currents spanning the entire page width cleanly
const RIBBONS: RibbonSeed[] = [
  { xFrac: 0.06, amplitude: 0.045, freq: 1.5, alpha: 0.18, width: 2.0 },
  { xFrac: 0.28, amplitude: 0.055, freq: 1.85, alpha: 0.18, width: 2.0 },
  { xFrac: 0.52, amplitude: 0.06, freq: 1.4, alpha: 0.16, width: 2.0 },
  { xFrac: 0.74, amplitude: 0.05, freq: 1.95, alpha: 0.2, width: 2.2 },
  { xFrac: 0.93, amplitude: 0.048, freq: 1.65, alpha: 0.24, width: 2.5 },
];

function resolveAccentColor(): string {
  const probe = document.createElement("span");
  probe.style.color = "var(--color-accent)";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color || "currentColor";
}

/**
 * Full-page cool laminar airflow stream that begins as the hero AC wings open
 * and flows continuously across every section down to the footer.
 */
export default function AirflowStream() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const accentStroke = resolveAccentColor();
    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 768;
    let scrollProgress = 0;
    let smoothProgress = 0;
    let rafId = 0;
    let lastDraw = 0;
    let phaseTime = 0;

    const count = isMobile ? 20 : 44;
    const particles: StreamParticle[] = Array.from({ length: count }, (_, i) => ({
      t: i / count,
      laneIndex: i % RIBBONS.length,
      speed: 0.045 + (i % 5) * 0.012,
      size: 1.6 + (i % 3) * 0.85,
      jitter: (i % 7) * 0.45,
    }));

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      isMobile = width < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const scrollTrigger = ScrollTrigger.create({
      trigger: document.documentElement,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        scrollProgress = self.progress;
      },
    });

    const getRibbonX = (
      normY: number,
      ribbon: RibbonSeed,
      prog: number,
      time: number
    ) => {
      const baseOrigin = width * ribbon.xFrac;
      const sweepTravel = prog * 1.6 + normY * 0.9;
      const swayAmplitude = isMobile
        ? width * 0.045
        : Math.min(64, width * ribbon.amplitude);
      const sideSway =
        Math.sin(sweepTravel * Math.PI * ribbon.freq + time * 0.72 + ribbon.xFrac * 4) *
        swayAmplitude;
      return baseOrigin + sideSway;
    };

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);

      if (document.hidden || now - lastDraw < 28) return;
      const dt = lastDraw ? Math.min(0.05, (now - lastDraw) / 1000) : 0.016;
      lastDraw = now;
      phaseTime += dt;

      const lerpRate = scrollProgress < 0.14 ? 0.35 : 0.14;
      smoothProgress += (scrollProgress - smoothProgress) * lerpRate;

      // Begins flowing seamlessly once AC wing opens inside hero (~22% total page scroll)
      // and flows continuously across every section down to the bottom of the site
      const entryFade = Math.min(1, Math.max(0, (smoothProgress - 0.14) / 0.06));
      const footerFade = Math.min(1, Math.max(0, (0.99 - smoothProgress) / 0.04));
      const masterAlpha = entryFade * footerFade;

      ctx.clearRect(0, 0, width, height);
      if (masterAlpha <= 0.01) return;

      ctx.strokeStyle = accentStroke;
      ctx.fillStyle = accentStroke;
      ctx.lineCap = "round";

      const steps = isMobile ? 20 : 32;
      for (let rIdx = 0; rIdx < RIBBONS.length; rIdx++) {
        if (isMobile && (rIdx === 1 || rIdx === 3)) continue;
        const ribbon = RIBBONS[rIdx];
        ctx.save();
        ctx.globalAlpha = ribbon.alpha * masterAlpha;
        ctx.lineWidth = ribbon.width;
        ctx.beginPath();

        for (let s = 0; s <= steps; s++) {
          const normY = s / steps;
          const x = getRibbonX(normY, ribbon, smoothProgress, phaseTime);
          const y = normY * height;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      const activeCount = isMobile ? 16 : particles.length;
      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        const ribbon = RIBBONS[p.laneIndex];
        const flowOffset = (p.t + phaseTime * p.speed + smoothProgress * 2.2) % 1;
        const x =
          getRibbonX(flowOffset, ribbon, smoothProgress, phaseTime) +
          Math.sin(phaseTime * 1.4 + p.jitter) * 8;
        const y = flowOffset * height;

        const edgeSoftness = Math.sin(flowOffset * Math.PI);
        ctx.save();
        ctx.globalAlpha = 0.36 * masterAlpha * edgeSoftness;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      scrollTrigger.kill();
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
