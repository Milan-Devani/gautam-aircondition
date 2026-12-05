"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import LoadingScreen from "@/components/ui/LoadingScreen";
import ActionButton from "@/components/ui/ActionButton";
import { useWindowSize } from "@/hooks/useWindowSize";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useGsapContext } from "@/hooks/useGsapContext";
import { cn } from "@/lib/utils";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => <LoadingScreen progress={25} />,
});

const STAGE_CONTROLS = [
  { label: "Closed", progress: 0.08, detail: "Resting unit" },
  { label: "Open panel", progress: 0.45, detail: "Intake & louver open" },
  { label: "Cool airflow", progress: 0.86, detail: "Blower & stream active" },
];

export default function HeroSection() {
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [manualProgress, setManualProgress] = useState<number | null>(null);
  const { width } = useWindowSize();
  const reducedMotion = useReducedMotion();

  const deviceTier: "mobile" | "tablet" | "desktop" =
    width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (!heroTrackRef.current) return;

      if (prefersReducedMotion) {
        setScrollProgress(0.55);
        return;
      }

      ScrollTrigger.create({
        trigger: heroTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => {
          setManualProgress(null);
          setScrollProgress(self.progress);
        },
      });
    },
    { scope: heroTrackRef, dependencies: [reducedMotion] }
  );

  const effectiveProgress = manualProgress ?? scrollProgress;
  const activeControlIndex = STAGE_CONTROLS.reduce((bestIdx, item, idx) => {
    const currentDiff = Math.abs(effectiveProgress - item.progress);
    const bestDiff = Math.abs(
      effectiveProgress - STAGE_CONTROLS[bestIdx].progress
    );
    return currentDiff < bestDiff ? idx : bestIdx;
  }, 0);

  return (
    <section
      id="home"
      ref={heroTrackRef}
      aria-label="Gautam Aircondition 3D Showcase"
      className={
        reducedMotion
          ? "relative min-h-dvh w-full bg-paper"
          : "relative min-h-[165dvh] w-full bg-paper"
      }
    >
      <div className="sticky top-0 flex min-h-dvh w-full items-center pt-20 pb-8 lg:pt-24 lg:pb-12">
        <div className="container-shell">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-5 text-left">
              <h1 className="text-4xl font-medium tracking-[-0.03em] text-ink sm:text-5xl lg:text-[62px] leading-[1.03]">
                Experience the perfect climate.
              </h1>

              <p className="mt-5 max-w-[46ch] text-base sm:text-lg text-ink-2 leading-relaxed">
                Air conditioning systems, sizing guidance, and showroom care for homes and workplaces.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ActionButton href="#products" variant="primary">
                  <span>Explore categories</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </ActionButton>
                <ActionButton href="#contact" variant="secondary">
                  <span>Contact showroom</span>
                </ActionButton>
              </div>

              <div className="mt-8 border-t border-rule pt-4 flex items-center justify-between text-xs text-muted">
                <span>
                  {STAGE_CONTROLS[activeControlIndex]?.detail}
                </span>
                <span className="font-mono tabular-nums">
                  {Math.round(effectiveProgress * 100)}%
                </span>
              </div>
            </div>

            {/* Interactive 3D AC Stage */}
            <div className="lg:col-span-7 min-w-0">
              <div className="overflow-hidden rounded-panel border border-rule bg-paper-2">
                <div className="relative h-[320px] sm:h-[420px] lg:h-[490px] w-full">
                  <Scene
                    scrollProgress={effectiveProgress}
                    deviceTier={deviceTier}
                    reducedMotion={reducedMotion}
                  />
                </div>

                {/* Interactive Stage Selector Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-plate px-4 py-3 sm:px-5">
                  <span className="text-xs text-muted">
                    Scroll page or select stage
                  </span>
                  <div
                    role="group"
                    aria-label="Air conditioner animation stage"
                    className="inline-flex rounded-control border border-rule bg-paper-2 p-1 gap-1"
                  >
                    {STAGE_CONTROLS.map((stage, idx) => {
                      const isActive = activeControlIndex === idx;
                      return (
                        <button
                          key={stage.label}
                          type="button"
                          onClick={() => setManualProgress(stage.progress)}
                          aria-pressed={isActive}
                          className={cn(
                            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150",
                            isActive
                              ? "bg-ink text-plate"
                              : "text-ink-2 hover:text-ink"
                          )}
                        >
                          {stage.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
