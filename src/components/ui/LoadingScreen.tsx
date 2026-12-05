"use client";

interface LoadingScreenProps {
  progress?: number;
  label?: string;
}

export default function LoadingScreen({
  progress = 0,
  label = "Loading 3D air conditioner view",
}: LoadingScreenProps) {
  const pct = Math.min(100, Math.max(12, Math.round(progress)));

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-paper-2 p-6"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="surface-card w-full max-w-xs p-6 text-left">
        <p className="text-sm font-medium text-ink">{label}</p>
        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-paper-3">
          <div
            className="h-full origin-left bg-accent transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-muted tabular-nums">{pct}%</p>
      </div>
    </div>
  );
}
