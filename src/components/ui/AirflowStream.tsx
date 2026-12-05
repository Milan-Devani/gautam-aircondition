"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { gsap } from "gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface RibbonSeed {
  laneOffset: number;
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

const RIBBONS: RibbonSeed[] = [
  { laneOffset: -0.04, amplitude: 0.06, freq: 1.8, alpha: 0.14, width: 1.8 },
  { laneOffset: 0, amplitude: 0.08, freq: 1.45, alpha: 0.2, width: 2.2 },
  { laneOffset: 0.045, amplitude: 0.055, freq: 2.1, alpha: 0.12, width: 1.4 },
];

/**
 * Resolve CSS token colors dynamically at runtime without hardcoding hex/rgba values.
 */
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
 * Subtle continuous cool airflow ribbons & particles weaving across sections,
 * scrubbed with document scroll position and automatically paused offscreen or under reduced motion.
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

    const particles: StreamParticle[] = Array.from(
      { length: isMobile ? 12 : 26 },
      (_, i) => ({
        t: i / (isMobile ? 12 : 26),
        laneIndex: i % RIBBONS.length,
        speed: 0.045 + (i % 5) * 0.012,
        size: 1.6 + (i % 3) * 0.85,
        jitter: (i % 7) * 0.4,
      })
    );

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

    const getRibbonX = (normY: number, ribbon: RibbonSeed, prog: number, time: number) => {
      const originX = isMobile ? width * 0.92 : width * 0.95;
      const sweepTravel = prog * 1.4 + normY * 0.85;
      const swayAmplitude = isMobile ? width * 0.025 : Math.min(46, width * 0.032);
      const sideSway =
        Math.sin(sweepTravel * Math.PI * ribbon.freq + time * 0.65) *
        swayAmplitude;
      const driftTowardMargin =
        Math.sin(prog * Math.PI * 1.15 + normY * 1.15) *
        Math.min(64, width * 0.045);
      return originX - driftTowardMargin + sideSway + ribbon.laneOffset * width * 0.45;
    };

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);

      if (document.hidden || now - lastDraw < 28) return;
      const dt = lastDraw ? Math.min(0.05, (now - lastDraw) / 1000) : 0.016;
      lastDraw = now;
      phaseTime += dt;

      smoothProgress += (scrollProgress - smoothProgress) * 0.14;

      // Activate gently only as Stage 3-5 airflow begins descending beyond hero
      const entryFade = Math.min(1, Math.max(0, (smoothProgress - 0.04) / 0.1));
      const footerFade = Math.min(1, Math.max(0, (0.97 - smoothProgress) / 0.08));
      const masterAlpha = entryFade * footerFade;

      ctx.clearRect(0, 0, width, height);
      if (masterAlpha <= 0.01) return;

      ctx.strokeStyle = accentStroke;
      ctx.fillStyle = accentStroke;
      ctx.lineCap = "round";

      // Draw graceful sinusoidal cooling ribbons along outer margin
      const steps = isMobile ? 20 : 30;
      for (let rIdx = 0; rIdx < RIBBONS.length; rIdx++) {
        if (isMobile && rIdx === 2) continue;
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

      // Draw subtle sparse mist beads riding the curved stream
      const activeCount = isMobile ? 12 : particles.length;
      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        const ribbon = RIBBONS[p.laneIndex];
        const flowOffset = (p.t + phaseTime * p.speed + smoothProgress * 1.8) % 1;
        const x =
          getRibbonX(flowOffset, ribbon, smoothProgress, phaseTime) +
          Math.sin(phaseTime * 1.4 + p.jitter) * 5;
        const y = flowOffset * height;

        const edgeSoftness = Math.sin(flowOffset * Math.PI);
        ctx.save();
        ctx.globalAlpha = 0.28 * masterAlpha * edgeSoftness;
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
