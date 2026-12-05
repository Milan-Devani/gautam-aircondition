"use client";

import { useEffect, useRef, useState } from "react";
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
  { label: "Closed", progress: 0.05, detail: "Resting concealed fascia" },
  { label: "Opening", progress: 0.32, detail: "Panel & main wing unseal" },
  { label: "Louvers", progress: 0.56, detail: "Three-wing airflow sweep" },
  { label: "Full cool", progress: 0.78, detail: "Peak mist dispersion" },
  { label: "Flow out", progress: 0.96, detail: "Stream enters showroom" },
];

function getStageIndexForProgress(progress: number): number {
  if (progress < 0.2) return 0;
  if (progress < 0.44) return 1;
  if (progress < 0.7) return 2;
  if (progress < 0.88) return 3;
  return 4;
}

export default function HeroSection() {
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0.05);
  const percentTextRef = useRef<HTMLSpanElement>(null);
  const [activeStage, setActiveStage] = useState(0);
  const [isSceneVisible, setIsSceneVisible] = useState(true);
  const { width } = useWindowSize();
  const reducedMotion = useReducedMotion();

  const deviceTier: "mobile" | "tablet" | "desktop" =
    width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  // Pause WebGL render loop completely when hero leaves the viewport
  useEffect(() => {
    const el = heroTrackRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsSceneVisible(entries[0].isIntersecting);
        }
      },
      { rootMargin: "140px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (!heroTrackRef.current) return;

      if (prefersReducedMotion) {
        progressRef.current = 0.56;
        setActiveStage(2);
        if (percentTextRef.current) {
          percentTextRef.current.textContent = "56%";
        }
        return;
      }

      ScrollTrigger.create({
        trigger: heroTrackRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => {
          const p = self.progress;
          progressRef.current = p;

          if (percentTextRef.current) {
            percentTextRef.current.textContent = `${Math.round(p * 100)}%`;
          }

          const nextStage = getStageIndexForProgress(p);
          setActiveStage((prev) => (prev !== nextStage ? nextStage : prev));
        },
      });
    },
    { scope: heroTrackRef, dependencies: [reducedMotion] }
  );

  const handleStageSelect = (idx: number) => {
    const targetStage = STAGE_CONTROLS[idx];
    if (!targetStage) return;

    if (reducedMotion || !heroTrackRef.current) {
      setActiveStage(idx);
      progressRef.current = targetStage.progress;
      if (percentTextRef.current) {
        percentTextRef.current.textContent = `${Math.round(targetStage.progress * 100)}%`;
      }
      return;
    }

    const rect = heroTrackRef.current.getBoundingClientRect();
    const trackTop = rect.top + window.scrollY;
    const scrollable = Math.max(0, heroTrackRef.current.offsetHeight - window.innerHeight);
    if (scrollable > 0) {
      window.scrollTo({
        top: trackTop + scrollable * targetStage.progress,
        behavior: "smooth",
      });
    } else {
      setActiveStage(idx);
      progressRef.current = targetStage.progress;
    }
  };

  return (
    <section
      id="home"
      ref={heroTrackRef}
      aria-label="Gautam Aircondition Full-Width 3D Showcase"
      className={
        reducedMotion
          ? "relative min-h-dvh w-full bg-paper"
          : "relative min-h-[175dvh] w-full bg-paper"
      }
    >
      <div className="sticky top-0 flex min-h-dvh w-full flex-col justify-between pt-16 sm:pt-[72px]">
        {/* Full-Width Edge-to-Edge 3D AC Stage */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[380px] lg:min-h-[430px] w-full bg-paper-2">
          <div className="absolute inset-0">
            <Scene
              progressRef={progressRef}
              isVisible={isSceneVisible}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>

        {/* Full-Width Architectural Headline & Stage Controls Strip */}
        <div className="w-full border-t border-rule bg-paper">
          <div className="container-shell pt-3 pb-14 sm:py-5 lg:py-6">
            {/* Top Scrub Progress & Interactive Stage Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-rule pb-3 mb-4 sm:mb-5">
              <div className="flex items-center justify-between sm:justify-start gap-3 text-xs text-muted">
                <span>{STAGE_CONTROLS[activeStage]?.detail}</span>
                <span ref={percentTextRef} className="font-mono tabular-nums text-ink">
                  5%
                </span>
              </div>

              <div
                role="group"
                aria-label="Air conditioner animation stage"
                className="grid w-full sm:w-auto grid-cols-5 sm:flex rounded-control border border-rule bg-paper-2 p-1 gap-1"
              >
                {STAGE_CONTROLS.map((stage, idx) => {
                  const isActive = activeStage === idx;
                  return (
                    <button
                      key={stage.label}
                      type="button"
                      onClick={() => handleStageSelect(idx)}
                      aria-pressed={isActive}
                      className={cn(
                        "rounded-md px-1.5 py-1.5 sm:px-3 text-[11px] sm:text-xs font-medium text-center",
                        isActive
                          ? "bg-ink text-plate"
                          : "bg-transparent text-ink-2 hover:text-ink"
                      )}
                    >
                      {stage.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Split Typography + Primary/Secondary Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-4 lg:gap-10">
              <div className="lg:col-span-7 text-left">
                <h1 className="text-3xl font-medium tracking-[-0.03em] text-ink sm:text-4xl lg:text-[48px] leading-[1.06]">
                  Experience the perfect climate.
                </h1>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-row sm:items-center justify-between gap-4">
                <p className="max-w-[34ch] text-sm text-ink-2 leading-relaxed">
                  Air conditioning systems, sizing guidance, and showroom care for homes and workplaces.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <ActionButton href="#products" variant="primary">
                    <span>Explore</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </ActionButton>
                  <ActionButton href="#contact" variant="secondary">
                    <span>Contact</span>
                  </ActionButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
