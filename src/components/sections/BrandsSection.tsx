"use client";

import { useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { brands } from "@/data/brands";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

export default function BrandsSection() {
  const activeBrands = brands.filter((b) => b.isActive);
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  if (activeBrands.length === 0) return null;

  return (
    <section
      id="brands"
      aria-label="AC brands we deal in"
      className="border-t border-rule bg-paper py-20 lg:py-24 overflow-hidden"
    >
      <div className="container-shell mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <SectionHeading
          align="left"
          title="Brands we deal in."
          description="We supply and install products from 12 of the world's leading air conditioning brands across Ankleshwar and Bharuch."
        />

        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            className="btn-secondary min-h-[40px] px-4 text-xs self-start"
            aria-pressed={paused}
          >
            {paused ? (
              <>
                <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Resume strip</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Pause strip</span>
              </>
            )}
          </button>
        )}
      </div>

      {reducedMotion ? (
        <div className="container-shell grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {activeBrands.map((brand) => (
            <div
              key={brand.id}
              className="surface-card flex flex-col items-center justify-center p-5 text-center"
            >
              <Image
                src={brand.logo}
                alt={`${brand.name} air conditioners — Gautam Air Condition`}
                width={150}
                height={48}
                loading="eager"
                className="h-11 w-auto object-contain"
              />
              <span className="mt-2 text-xs text-muted">{brand.tagline}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative group">
          <div
            className={cn(
              "flex w-max animate-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]",
              paused && "[animation-play-state:paused]"
            )}
          >
            {[...activeBrands, ...activeBrands].map((brand, idx) => (
              <div
                key={`${brand.id}-${idx}`}
                className="surface-card mx-3 flex min-w-[215px] flex-col items-center justify-center px-6 py-5 text-center"
              >
                <Image
                  src={brand.logo}
                  alt={
                    idx < activeBrands.length
                      ? `${brand.name} air conditioners — Gautam Air Condition`
                      : ""
                  }
                  width={150}
                  height={48}
                  loading="eager"
                  className="h-11 w-auto object-contain"
                />
                <p className="mt-2 text-xs text-muted">{brand.tagline}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
