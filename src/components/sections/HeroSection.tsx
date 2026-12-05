"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { gsap } from "gsap";
import {
  ArrowRight,
  Layers,
  Power,
  Wind,
  X,
} from "lucide-react";
import LoadingScreen from "@/components/ui/LoadingScreen";
import ActionButton from "@/components/ui/ActionButton";
import { useWindowSize } from "@/hooks/useWindowSize";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useGsapContext } from "@/hooks/useGsapContext";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACLouverAngle } from "@/components/three/Airflow";
import type { ACPartId } from "@/components/three/ACFilters";
import { cn } from "@/lib/utils";

const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
  loading: () => <LoadingScreen progress={25} />,
});

const CHAPTERS = [
  {
    id: "closed",
    label: "Hero",
    progress: 0.04,
    chapterTitle: "Experience the perfect climate.",
    chapterBody:
      "Architectural cooling systems engineered for quiet rooms, clean air distribution, and showroom guidance.",
    detail: "01 Architectural facade at rest",
  },
  {
    id: "reveal",
    label: "Reveal",
    progress: 0.25,
    chapterTitle: "Precision intake, silently revealed.",
    chapterBody:
      "Drag across the unit to inspect proportions as the top-hinged fascia lifts and outer louvers unseal.",
    detail: "02 Motorized fascia & wing reveal",
  },
  {
    id: "airflow",
    label: "Airflow",
    progress: 0.56,
    chapterTitle: "The power of laminar cool air.",
    chapterBody:
      "Volumetric Coanda ribbons and three-stage horizontal deflectors sweep conditioned air evenly down the wall.",
    detail: "03 Shader airflow & cross-flow blower",
  },
  {
    id: "exploded",
    label: "Explode",
    progress: 0.88,
    chapterTitle: "Inside the cooling architecture.",
    chapterBody:
      "Click any separated subsystem in 3D or drag to orbit around the intake filters, evaporator coil, rotor, and louvers.",
    detail: "04 Interactive 3D exploded anatomy",
  },
];

const PART_DETAILS: Record<
  ACPartId,
  { name: string; role: string; summary: string }
> = {
  cover: {
    name: "Front intake panel",
    role: "Top-hinged architectural fascia",
    summary:
      "Conceals upper filtration bays cleanly at rest and pivots upward smoothly without disturbing wall alignment.",
  },
  filters: {
    name: "Dual mesh air filters",
    role: "Removable pre-filtration cassettes",
    summary:
      "Capture dust and household particulates before air enters the heat-exchange fins, sliding forward for quick rinsing.",
  },
  coil: {
    name: "Evaporator cooling coil",
    role: "Finned heat exchanger",
    summary:
      "Multi-row aluminum fins bonded across copper refrigerant tubes transfer indoor heat away cleanly.",
  },
  blower: {
    name: "Cross-flow blower drum",
    role: "12-blade balanced rotor",
    summary:
      "Spins along the full cabinet width to pull air through the coil and project an even sheet of cooled air.",
  },
  louvers: {
    name: "Tri-wing horizontal louvers",
    role: "Coanda & vertical sweep vanes",
    summary:
      "Three independent horizontal wings and seven inner vertical vanes tune cooling throw across compact or open spaces.",
  },
};

function getChapterIndex(progress: number): number {
  if (progress < 0.16) return 0;
  if (progress < 0.42) return 1;
  if (progress < 0.72) return 2;
  return 3;
}

export default function HeroSection() {
  const heroTrackRef = useRef<HTMLDivElement>(null);
  const lightWashRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0.04);
  const percentTextRef = useRef<HTMLSpanElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  const [activeChapter, setActiveChapter] = useState(0);
  const [isSceneVisible, setIsSceneVisible] = useState(true);

  const [powerOn, setPowerOn] = useState(true);
  const [coolingMode, setCoolingMode] = useState<ACCoolingMode>("cool");
  const [louverAngle, setLouverAngle] = useState<ACLouverAngle>("auto");
  const [manualExplode, setManualExplode] = useState(false);
  const [highlightedPart, setHighlightedPart] = useState<ACPartId | null>(null);
  const [selectedPart, setSelectedPart] = useState<ACPartId | null>(null);

  const { width } = useWindowSize();
  const reducedMotion = useReducedMotion();

  const deviceTier: "mobile" | "tablet" | "desktop" =
    width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  // Pause WebGL render loop completely when hero scrolls past viewport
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

  // Subtle initial character reveal on the opening editorial headline
  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !headlineRef.current) return;
      const words = headlineRef.current.querySelectorAll("[data-word]");
      if (words.length === 0) return;

      gsap.from(words, {
        y: 16,
        opacity: 0,
        stagger: 0.04,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: heroTrackRef, dependencies: [] }
  );

  // Continuous 3-chapter ScrollTrigger scrub driving AC reveal, shader airflow & exploded view
  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (!heroTrackRef.current) return;

      if (prefersReducedMotion) {
        progressRef.current = 0.52;
        setActiveChapter(2);
        if (lightWashRef.current) {
          lightWashRef.current.style.opacity = "1";
        }
        if (percentTextRef.current) {
          percentTextRef.current.textContent = "52%";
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

          // Smoothly transition dark studio (0%-45%) into cool sunlit architecture (45%-68%)
          const lightAlpha = Math.min(1, Math.max(0, (p - 0.36) / 0.24));
          if (lightWashRef.current) {
            lightWashRef.current.style.opacity = String(lightAlpha);
          }

          const nextChapter = getChapterIndex(p);
          setActiveChapter((prev) => (prev !== nextChapter ? nextChapter : prev));
        },
      });
    },
    { scope: heroTrackRef, dependencies: [reducedMotion] }
  );

  const handleChapterSelect = (idx: number) => {
    const chapter = CHAPTERS[idx];
    if (!chapter) return;

    if (idx !== 3 && manualExplode) {
      setManualExplode(false);
    }

    if (reducedMotion || !heroTrackRef.current) {
      setActiveChapter(idx);
      progressRef.current = chapter.progress;
      const lightAlpha = Math.min(1, Math.max(0, (chapter.progress - 0.36) / 0.24));
      if (lightWashRef.current) {
        lightWashRef.current.style.opacity = String(lightAlpha);
      }
      if (percentTextRef.current) {
        percentTextRef.current.textContent = `${Math.round(chapter.progress * 100)}%`;
      }
      return;
    }

    const rect = heroTrackRef.current.getBoundingClientRect();
    const trackTop = rect.top + window.scrollY;
    const scrollable = Math.max(
      0,
      heroTrackRef.current.offsetHeight - window.innerHeight
    );
    if (scrollable > 0) {
      window.scrollTo({
        top: trackTop + scrollable * chapter.progress,
        behavior: "smooth",
      });
    } else {
      setActiveChapter(idx);
      progressRef.current = chapter.progress;
    }
  };

  const cycleMode = () => {
    setCoolingMode((prev) =>
      prev === "quiet" ? "cool" : prev === "cool" ? "turbo" : "quiet"
    );
  };

  const cycleAngle = () => {
    setLouverAngle((prev) =>
      prev === "auto" ? "high" : prev === "high" ? "direct" : "auto"
    );
  };

  const currentChapter = CHAPTERS[activeChapter] || CHAPTERS[0];
  const inspectedInfo = selectedPart ? PART_DETAILS[selectedPart] : null;
  const headlineWords = currentChapter.chapterTitle.split(" ");

  return (
    <section
      id="home"
      ref={heroTrackRef}
      aria-label="Gautam Aircondition 3D Cinematic Experience"
      className={
        reducedMotion
          ? "relative min-h-dvh w-full bg-paper"
          : "relative min-h-[290dvh] w-full bg-paper"
      }
    >
      <div className="sticky top-0 flex min-h-dvh w-full flex-col justify-between pt-16 sm:pt-[72px] bg-ink transition-colors duration-300">
        {/* Continuous Light Architectural Backdrop Layer (fades in smoothly during airflow phase) */}
        <div
          ref={lightWashRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-paper-2"
          style={{ opacity: reducedMotion ? 1 : 0 }}
        />

        {/* Full-Width Interactive 3D Stage */}
        <div className="relative z-10 flex-1 min-h-[250px] sm:min-h-[360px] lg:min-h-[420px] w-full">
          <div className="absolute inset-0">
            <Scene
              progressRef={progressRef}
              isVisible={isSceneVisible}
              powerOn={powerOn}
              coolingMode={coolingMode}
              louverAngle={louverAngle}
              manualExplode={manualExplode}
              highlightedPart={highlightedPart}
              onHoverPart={setHighlightedPart}
              onSelectPart={(part) => setSelectedPart(part)}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Interactive Part Inspection Overlay (when user clicks a 3D component) */}
          {inspectedInfo && (
            <aside
              aria-label="Selected AC component details"
              className="surface-card absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-sm z-20 p-4 sm:p-5 bg-plate text-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-accent">
                    {inspectedInfo.role}
                  </p>
                  <h3 className="text-base font-medium text-ink mt-0.5">
                    {inspectedInfo.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPart(null)}
                  aria-label="Close component inspector"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-rule text-ink-2 hover:text-ink hover:bg-paper-2"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
              <p className="mt-2 text-xs sm:text-sm text-ink-2 leading-relaxed">
                {inspectedInfo.summary}
              </p>
            </aside>
          )}
        </div>

        {/* Full-Width Editorial Typography + Interactive 3D Unit Controls */}
        <div className="relative z-10 w-full border-t border-rule bg-paper text-ink">
          <div className="container-shell pt-3 pb-10 sm:py-5 lg:py-6">
            {/* Chapter Scrub Pills + Interactive 3D AC Mode Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 border-b border-rule pb-3 mb-4">
              <div className="flex items-center justify-between lg:justify-start gap-3 text-xs">
                <span className="text-muted">
                  {currentChapter.detail}
                </span>
                <span
                  ref={percentTextRef}
                  className="font-mono tabular-nums text-ink"
                >
                  4%
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
                {/* Interactive Unit Controls: Power, Cooling Mode, Louver Angle, Explode */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPowerOn((prev) => !prev)}
                    aria-pressed={powerOn}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1.5 text-xs font-medium",
                      powerOn
                        ? "border-accent bg-accent-soft text-ink"
                        : "border-rule bg-plate text-muted"
                    )}
                  >
                    <Power className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{powerOn ? "Power on" : "Standby"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={cycleMode}
                    className="inline-flex items-center gap-1.5 rounded-control border border-rule bg-plate px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    <Wind className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                    <span>Mode: {coolingMode}</span>
                  </button>

                  <button
                    type="button"
                    onClick={cycleAngle}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-control border border-rule bg-plate px-2.5 py-1.5 text-xs font-medium text-ink-2 hover:text-ink"
                  >
                    <span>Angle: {louverAngle}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setManualExplode((prev) => !prev)}
                    aria-pressed={manualExplode}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-control border px-2.5 py-1.5 text-xs font-medium",
                      manualExplode
                        ? "border-accent bg-accent-soft text-ink"
                        : "border-rule bg-plate text-ink-2 hover:text-ink"
                    )}
                  >
                    <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Explode</span>
                  </button>
                </div>

                {/* Scroll Chapter Selector */}
                <div
                  role="group"
                  aria-label="Air conditioner animation stage"
                  className="grid w-full sm:w-auto grid-cols-4 sm:flex rounded-control border border-rule bg-paper-2 p-1 gap-1"
                >
                  {CHAPTERS.map((stage, idx) => {
                    const isActive = activeChapter === idx;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => handleChapterSelect(idx)}
                        aria-pressed={isActive}
                        className={cn(
                          "rounded-md px-2 py-1 text-[11px] sm:text-xs font-medium text-center",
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
            </div>

            {/* Bottom Split Typography + Primary/Secondary Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-4 lg:gap-10">
              <div className="lg:col-span-7 text-left">
                <h1
                  ref={headlineRef}
                  className="text-3xl font-medium tracking-[-0.03em] text-ink sm:text-4xl lg:text-[46px] leading-[1.06]"
                >
                  {headlineWords.map((word, idx) => (
                    <span
                      key={`${word}-${idx}`}
                      data-word
                      className="inline-block mr-[0.26em]"
                    >
                      {word}
                    </span>
                  ))}
                </h1>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="max-w-[36ch] text-sm leading-relaxed text-ink-2">
                  {currentChapter.chapterBody}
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
