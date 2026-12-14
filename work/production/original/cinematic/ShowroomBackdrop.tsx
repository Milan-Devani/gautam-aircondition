"use client";

import type { RefObject } from "react";

interface ShowroomBackdropProps {
  outdoorSkyRef: RefObject<HTMLDivElement>;
  curtainLayerRef: RefObject<HTMLDivElement>;
  lightWashRef: RefObject<HTMLDivElement>;
  reducedMotion: boolean;
}

/**
 * Scroll-reactive backdrop layers behind the 3D WebGL stage:
 * - Outdoor sky-horizon wash during Stage 1 Exterior approach
 * - Deep navy studio focus as Split AC sweeps from left wall
 * - Sunlit ice-blue architectural wash + gentle sheer breeze curtains as cool air flows
 */
export default function ShowroomBackdrop({
  outdoorSkyRef,
  curtainLayerRef,
  lightWashRef,
  reducedMotion,
}: ShowroomBackdropProps) {
  return (
    <>
      {/* Stage 1 Outdoor Architectural Sky Gradient (fades smoothly into studio navy indoors) */}
      <div
        ref={outdoorSkyRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: reducedMotion ? 0 : 1,
          background:
            "linear-gradient(180deg, #dbeeff 0%, #c1def5 46%, #8eb7d9 74%, #102542 100%)",
        }}
      />

      {/* Sunlit Architectural Ice-Blue Wash (fades in smoothly during Cool Airflow stage) */}
      <div
        ref={lightWashRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-paper-2"
        style={{ opacity: reducedMotion ? 1 : 0 }}
      />

      {/* Gentle Sheer Curtain Breeze Strips reacting to cool airflow */}
      <div
        ref={curtainLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{ opacity: 0 }}
      >
        <div className="absolute inset-y-0 left-0 w-14 sm:w-24 flex justify-between px-2 opacity-65">
          <div
            className="h-full w-3 sm:w-4 origin-top skew-x-[-3deg]"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--color-accent-soft) 85%, transparent), transparent)",
            }}
          />
          <div
            className="h-full w-2 sm:w-3 origin-top skew-x-[-2deg]"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--color-accent-soft) 60%, transparent), transparent)",
            }}
          />
        </div>
        <div className="absolute inset-y-0 right-0 w-14 sm:w-24 flex justify-between px-2 opacity-65">
          <div
            className="h-full w-2 sm:w-3 origin-top skew-x-[2deg]"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--color-accent-soft) 60%, transparent), transparent)",
            }}
          />
          <div
            className="h-full w-3 sm:w-4 origin-top skew-x-[3deg]"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in oklab, var(--color-accent-soft) 85%, transparent), transparent)",
            }}
          />
        </div>
      </div>
    </>
  );
}
