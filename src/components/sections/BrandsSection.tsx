"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { animate, type AnimationPlaybackControls } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { brands, type BrandItem } from "@/data/brands";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const activeBrands = brands.filter((brand) => brand.isActive);
const cardWidth = 224;
const cardGap = 24;
const stripWidth = activeBrands.length * (cardWidth + cardGap);

function seekStrip(animation: Animation, time: number, duration: number) {
  // Each half of the track is identical, so seeking through either end is seamless.
  animation.currentTime = ((time % duration) + duration) % duration;
}

function BrandCard({ brand, className }: { brand: BrandItem; className: string }) {
  return (
    <div className={cn("surface-card flex flex-col items-center justify-center text-center", className)}>
      <div className="flex h-14 w-full max-w-[150px] flex-col justify-center">
        <div className={cn("relative w-full", brand.logoCaption ? "aspect-[822/124] overflow-hidden" : "h-full")}>
          <Image
            data-skeleton-image="loading"
            src={brand.logo}
            alt={brand.name}
            fill
            sizes="150px"
            loading="eager"
            unoptimized
            draggable={false}
            className={brand.logoCaption ? "object-cover object-top" : "object-contain"}
          />
        </div>
        {brand.logoCaption && (
          <span className="mt-0.5 text-xs font-medium leading-tight text-ink-2">{brand.logoCaption}</span>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">{brand.tagline}</p>
    </div>
  );
}

export default function BrandsSection() {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [stepping, setStepping] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const stepAnimation = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{
    animation: Animation;
    duration: number;
    pointerId: number;
    startX: number;
    startTime: number;
  } | null>(null);

  useEffect(() => {
    setDragging(false);
    setStepping(false);
    return () => {
      stepAnimation.current?.stop();
      drag.current = null;
    };
  }, [reducedMotion]);

  function getStripAnimation() {
    const animation = track.current?.getAnimations()[0];
    const duration = animation?.effect?.getComputedTiming().duration;
    if (animation && typeof duration === "number" && duration > 0) {
      return { animation, duration, startTime: Number(animation.currentTime ?? 0) };
    }
  }

  function moveByCard(direction: -1 | 1) {
    const strip = getStripAnimation();
    if (!strip || drag.current) return;

    const { animation, duration, startTime } = strip;
    stepAnimation.current?.stop();
    setStepping(true);
    stepAnimation.current = animate(startTime, startTime + direction * duration / activeBrands.length, {
      duration: 0.25,
      ease: "easeOut",
      onUpdate: (time) => seekStrip(animation, time, duration),
      onComplete: () => setStepping(false),
    });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const strip = getStripAnimation();
    if (!strip) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    stepAnimation.current?.stop();
    setStepping(false);
    drag.current = { ...strip, pointerId: event.pointerId, startX: event.clientX };
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current;
    if (gesture?.pointerId !== event.pointerId) return;

    const { animation, duration, startX, startTime } = gesture;
    seekStrip(animation, startTime + (startX - event.clientX) * duration / stripWidth, duration);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  if (activeBrands.length === 0) return null;

  return (
    <section
      id="brands"
      aria-label="AC brands we deal in"
      className="border-t border-rule bg-paper py-20 lg:py-24 overflow-hidden"
    >
      <div className="container-shell mb-10 flex flex-col sm:flex-row sm:justify-between gap-4">
        <SectionHeading
          align="left"
          title="Brands we deal in."
          description="We supply and install products from 12 of the world's leading air conditioning brands across Ankleshwar and Bharuch."
        />

        {!reducedMotion && (
          <div className="flex shrink-0 items-center gap-2 self-start">
            <button
              type="button"
              className="btn-secondary size-12 !p-0"
              aria-label="Previous brand"
              aria-controls="brand-strip"
              onClick={() => moveByCard(-1)}
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn-secondary size-12 !p-0"
              aria-label="Next brand"
              aria-controls="brand-strip"
              onClick={() => moveByCard(1)}
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPaused((prev) => !prev)}
              className="btn-secondary h-12 px-4 text-xs"
              aria-controls="brand-strip"
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Resume strip</span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Pause strip</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {reducedMotion ? (
        <div className="container-shell grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {activeBrands.map((brand) => (
            <BrandCard key={brand.id} brand={brand} className="p-5" />
          ))}
        </div>
      ) : (
        <div
          id="brand-strip"
          role="group"
          aria-label="Brand carousel"
          tabIndex={0}
          style={{ maxWidth: stripWidth }}
          className={cn(
            "group mx-auto overflow-hidden py-2 select-none touch-pan-y touch-pinch-zoom focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus focus-visible:-outline-offset-2",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            moveByCard(event.key === "ArrowLeft" ? -1 : 1);
          }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <div
            ref={track}
            className={cn(
              "flex w-max animate-marquee motion-reduce:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused] [@media(hover:hover)]:group-hover:[animation-play-state:paused]",
              (paused || dragging || stepping) && "[animation-play-state:paused]"
            )}
          >
            {[false, true].map((duplicate) => (
              <div
                key={String(duplicate)}
                aria-hidden={duplicate || undefined}
                className="flex shrink-0"
                style={{ width: stripWidth, gap: cardGap, paddingInline: cardGap / 2 }}
              >
                {activeBrands.map((brand) => (
                  <BrandCard key={brand.id} brand={brand} className="min-w-0 flex-1 px-4 py-5" />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
