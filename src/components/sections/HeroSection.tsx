"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { ArrowRight, ChevronDown, Sparkles, Wind } from "lucide-react";
import LoadingScreen from "@/components/ui/LoadingScreen";
import ActionButton from "@/components/ui/ActionButton";
import { useWindowSize } from "@/hooks/useWindowSize";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useGsapContext } from "@/hooks/useGsapContext";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => <LoadingScreen progress={25} />,
});

const STORY_STAGES = [
  { threshold: 0, label: "01 • Closed Precision" },
  { threshold: 0.2, label: "02 • Front Panel Opens" },
  { threshold: 0.44, label: "03 • Evaporator & Fan Active" },
  { threshold: 0.65, label: "04 • Cool Airflow Stream" },
  { threshold: 0.85, label: "05 • Space Comfort" },
];

export default function HeroSection() {
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { width } = useWindowSize();
  const reducedMotion = useReducedMotion();

  const deviceTier: "mobile" | "tablet" | "desktop" =
    width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (!heroTrackRef.current) return;

      // Hero typography entrance choreography
      if (copyRef.current && !prefersReducedMotion) {
        const items = copyRef.current.querySelectorAll("[data-hero-reveal]");
        if (items.length > 0) {
          import("gsap").then(({ gsap }) => {
            gsap.fromTo(
              items,
              { opacity: 0, y: 22 },
              {
                opacity: 1,
                y: 0,
                stagger: 0.08,
                duration: 0.8,
                ease: "power3.out",
                clearProps: "transform",
              }
            );
          });
        }
      }

      if (prefersReducedMotion) {
        setScrollProgress(0.58);
        return;
      }

      ScrollTrigger.create({
        trigger: heroTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => {
          setScrollProgress(self.progress);
        },
      });
    },
    { scope: heroTrackRef, dependencies: [reducedMotion] }
  );

  const activeStageIndex = STORY_STAGES.reduce((acc, stage, idx) => {
    return scrollProgress >= stage.threshold ? idx : acc;
  }, 0);

  return (
    <section
      id="home"
      ref={heroTrackRef}
      aria-label="Gautam Aircondition 3D Hero Showcase"
      className={
        reducedMotion
          ? "relative min-h-screen w-full bg-deep-navy"
          : "relative h-[240vh] w-full bg-deep-navy"
      }
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-gradient-to-b from-[#041122] via-[#071B35] to-[#0c2d54]">
        {/* Atmospheric radial cooling glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.22) 0%, rgba(223, 245, 255, 0.06) 35%, transparent 68%)",
          }}
        />

        {/* Interactive 3D Canvas */}
        <div className="absolute inset-0 z-0">
          <Scene
            scrollProgress={scrollProgress}
            deviceTier={deviceTier}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Hero Foreground Content Overlay */}
        <div
          ref={copyRef}
          className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-between px-4 pt-24 pb-8 sm:px-6 lg:px-8 pointer-events-none"
        >
          {/* Top Offer Pill + Live Stage HUD */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <a
              href="#products"
              data-hero-reveal
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-medium text-ice-blue transition-colors hover:bg-white/20 hover:border-electric-blue/50"
            >
              <Sparkles className="h-3.5 w-3.5 text-electric-blue" />
              <span>Product Categories &amp; Enquiries</span>
              <ArrowRight className="h-3.5 w-3.5 text-electric-blue" />
            </a>

            <div
              data-hero-reveal
              className="hidden md:inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-deep-navy/55 backdrop-blur-md px-4 py-1.5 text-xs font-medium text-ice-blue/90"
            >
              <Wind className="h-3.5 w-3.5 text-electric-blue" />
              <span className="tabular-nums">
                {STORY_STAGES[activeStageIndex]?.label}
              </span>
            </div>
          </div>

          {/* Bottom-weighted Editorial Copy so the 3D AC stays clearly framed at center-top */}
          <div className="mx-auto max-w-3xl text-center pb-2 sm:pb-6">
            <h1
              data-hero-reveal
              className="text-4xl font-extrabold tracking-[-0.02em] text-white sm:text-6xl lg:text-7xl leading-[1.05] drop-shadow-sm"
            >
              Experience the{" "}
              <span className="text-gradient-cool">Perfect Climate.</span>
            </h1>

            <p
              data-hero-reveal
              className="mx-auto mt-4 max-w-2xl text-sm sm:text-lg text-ice-blue/85 leading-relaxed"
            >
              Discover premium air conditioning solutions designed to bring comfort, efficiency, and freshness to every space.
            </p>

            {/* Primary Hero CTAs */}
            <div
              data-hero-reveal
              className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3.5 pointer-events-auto"
            >
              <ActionButton href="#products" variant="primary" className="w-full sm:w-auto px-7 py-3.5">
                <span>Explore Products</span>
                <ArrowRight className="h-4 w-4" />
              </ActionButton>
              <ActionButton href="#contact" variant="secondary" className="w-full sm:w-auto px-7 py-3.5">
                <span>Contact Us</span>
              </ActionButton>
            </div>

            {/* Scroll Indicator & Progress Track */}
            <div className="mt-6 flex flex-col items-center gap-2">
              <div className="h-1 w-32 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ice-blue to-electric-blue transition-[width] duration-150 ease-[var(--ease-out)]"
                  style={{ width: `${Math.max(8, Math.round(scrollProgress * 100))}%` }}
                />
              </div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-ice-blue/70">
                <span>
                  {scrollProgress < 0.75
                    ? "Scroll to open AC & activate airflow"
                    : "Continue to explore showroom"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 animate-bounce text-electric-blue" />
              </p>
            </div>
          </div>
        </div>

        {/* Seamless visual bridge into About section */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-ice-blue/35 to-transparent"
          style={{
            opacity: Math.min(1, Math.max(0.18, (scrollProgress - 0.55) / 0.45)),
          }}
        />
      </div>
    </section>
  );
}
