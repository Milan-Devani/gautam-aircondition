"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Thermometer } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const MODES = [
  {
    id: "quiet",
    label: "Quiet rest",
    fanRatio: 0.34,
    louverPosture: "Wide ceiling Coanda sweep",
    note: "Lower airflow speed suited to nighttime bedrooms and quiet reading rooms.",
  },
  {
    id: "balanced",
    label: "Balanced auto",
    fanRatio: 0.64,
    louverPosture: "Adaptive horizontal & vertical oscillation",
    note: "Modulates louver throw steadily as indoor temperatures stabilize.",
  },
  {
    id: "rapid",
    label: "Rapid chill",
    fanRatio: 0.96,
    louverPosture: "Full downward laminar aperture",
    note: "High-volume discharge for fast initial pull-down after high afternoon sun exposure.",
  },
] as const;

export default function SmartCoolingSection() {
  const [targetTemp, setTargetTemp] = useState(22);
  const [modeIndex, setModeIndex] = useState(1);
  const reducedMotion = useReducedMotion();
  const meterTransition = reducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 290, damping: 34, mass: 1 };

  const activeMode = MODES[modeIndex];
  const coolingLoadRatio = Math.min(1, Math.max(0.18, (30 - targetTemp) / 14));

  return (
    <section
      id="smart-cooling"
      className="border-t border-ink-2 bg-ink text-plate py-20 lg:py-28 [--color-accent:var(--color-on-dark)] [--color-accent-ink:var(--color-ink)]"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5">
            <SectionHeading
              theme="dark"
              align="left"
              title="Try different cooling settings."
              description="Adjust the temperature and airflow to see how an indoor unit responds."
            />

            <div className="mt-8 space-y-5 border-t border-ink-2 pt-6">
              <div>
                <div className="flex items-center justify-between text-xs text-paper-3 mb-2">
                  <span>Circulation intensity</span>
                  <span className="font-mono tabular-nums text-plate">
                    {Math.round(activeMode.fanRatio * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-2">
                  <motion.div
                    className="h-full origin-left bg-accent"
                    initial={false}
                    animate={{ scaleX: activeMode.fanRatio }}
                    transition={meterTransition}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-paper-3 mb-2">
                  <span>Thermal pull-down delta</span>
                  <span className="font-mono tabular-nums text-plate">
                    {Math.round(coolingLoadRatio * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-2">
                  <motion.div
                    className="h-full origin-left bg-accent"
                    initial={false}
                    animate={{ scaleX: coolingLoadRatio }}
                    transition={meterTransition}
                  />
                </div>
              </div>
            </div>

            <div className="mt-8">
              <Link
                href={`/contact?topic=${encodeURIComponent(
                  `Cooling Advice (${targetTemp}°C / ${activeMode.label})`
                )}`}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-control bg-plate px-6 text-sm font-medium text-ink transition-colors duration-150 hover:bg-accent hover:text-accent-ink"
              >
                <span>Get sizing recommendation</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          {/* Interactive Control & Response Panel */}
          <div className="lg:col-span-7">
            <div className="airflow-surface rounded-panel border border-ink-2 bg-ink p-5 sm:p-8 lg:p-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 border-b border-ink-2 pb-7">
                <div>
                  <div className="flex items-center gap-2 text-xs text-paper-3 mb-2">
                    <Thermometer className="h-4 w-4 text-accent" strokeWidth={1.5} />
                    <span>Target setpoint simulation</span>
                  </div>
                  <p className="font-mono text-5xl sm:text-6xl font-medium tracking-tight text-plate tabular-nums">
                    {targetTemp}°C
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetTemp((t) => Math.max(16, t - 1))}
                    disabled={targetTemp <= 16}
                    aria-label="Decrease target temperature"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-control border border-ink-2 text-plate transition-colors duration-150 hover:border-accent hover:text-accent disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetTemp((t) => Math.min(28, t + 1))}
                    disabled={targetTemp >= 28}
                    aria-label="Increase target temperature"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-control border border-ink-2 text-plate transition-colors duration-150 hover:border-accent hover:text-accent disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="mt-7">
                <p className="text-xs text-paper-3 mb-3">Airflow posture</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {MODES.map((mode, idx) => {
                    const active = idx === modeIndex;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setModeIndex(idx)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-control border px-4 py-3 text-left text-sm font-medium transition-colors duration-150",
                          active
                            ? "border-accent bg-ink-2 text-plate"
                            : "border-ink-2 bg-transparent text-paper-3 hover:text-plate"
                        )}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                <dl className="mt-7 divide-y divide-ink-2 border-t border-ink-2 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-4">
                    <dt className="font-medium text-paper-3">Louver posture</dt>
                    <dd className="sm:col-span-2 text-plate">
                      {activeMode.louverPosture}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-4">
                    <dt className="font-medium text-paper-3">Room guidance</dt>
                    <dd className="sm:col-span-2 text-paper-3 leading-relaxed">
                      {activeMode.note}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
