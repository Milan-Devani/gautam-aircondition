"use client";

interface LoadingScreenProps {
  progress?: number;
  label?: string;
}

export default function LoadingScreen({
  progress = 0,
  label = "Preparing 3D AC Experience",
}: LoadingScreenProps) {
  const pct = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-[32%] z-20 flex w-[min(90vw,20rem)] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ease-[var(--ease-out)]"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="glass-dark w-full rounded-2xl px-6 py-4 text-center shadow-glow-blue">
        <div className="mx-auto mb-3 h-7 w-7 rounded-full border-2 border-electric-blue/30 border-t-electric-blue animate-spin" />
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-electric-blue">
          Gautam Aircondition
        </p>
        <p className="mb-3 text-xs font-medium text-ice-blue/90">{label}</p>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ice-blue to-electric-blue transition-[width] duration-200 ease-[var(--ease-out)]"
            style={{ width: `${Math.max(12, pct)}%` }}
          />
        </div>
        {pct > 0 && (
          <p className="mt-2 text-xs text-ice-blue/70 tabular-nums">{pct}%</p>
        )}
      </div>
    </div>
  );
}
