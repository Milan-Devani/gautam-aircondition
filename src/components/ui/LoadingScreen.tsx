"use client";

import CoolingLoader from "@/components/ui/CoolingLoader";

interface LoadingScreenProps {
  progress?: number;
  label?: string;
}

export default function LoadingScreen({
  progress = 0,
  label = "Loading 3D air conditioner view",
}: LoadingScreenProps) {
  return (
    <div className="absolute inset-0 z-20 bg-paper-2">
      <CoolingLoader compact label={label} progress={progress} />
    </div>
  );
}
