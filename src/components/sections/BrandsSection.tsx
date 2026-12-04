"use client";

import Image from "next/image";
import SectionHeading from "@/components/ui/SectionHeading";
import { brands } from "@/data/brands";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export default function BrandsSection() {
  const activeBrands = brands.filter((b) => b.isActive);
  const reducedMotion = useReducedMotion();

  if (activeBrands.length === 0) return null;

  return (
    <section
      id="brands"
      aria-label="AC Brands We Offer"
      className="relative py-20 lg:py-28 bg-gradient-to-b from-white via-ice-blue/35 to-white overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-12">
        <SectionHeading
          eyebrow="Leading Manufacturers"
          title="Brands We Offer"
          description="Explore trusted residential and commercial air conditioning manufacturers available for consultation and showroom enquiry."
        />
      </div>

      {reducedMotion ? (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
          {activeBrands.map((brand) => (
            <div
              key={brand.id}
              className="flex flex-col items-center justify-center rounded-2xl border border-soft-silver bg-white p-5 shadow-sm"
            >
              <Image
                src={brand.logo}
                alt={`${brand.name} air conditioners`}
                width={150}
                height={48}
                className="h-12 w-auto object-contain"
              />
              <span className="mt-2 text-xs font-medium text-slate-500">
                {brand.tagline}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative group">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-32 bg-gradient-to-r from-white to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-32 bg-gradient-to-l from-white to-transparent"
          />

          <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
            {[...activeBrands, ...activeBrands].map((brand, idx) => (
              <div
                key={`${brand.id}-${idx}`}
                className="mx-3 flex min-w-[200px] flex-col items-center justify-center rounded-3xl border border-soft-silver/80 bg-white/95 px-6 py-5 shadow-sm transition-[border-color,box-shadow] duration-[180ms] ease-[var(--ease-out)] hover:border-electric-blue/50 hover:shadow-glass"
              >
                <Image
                  src={brand.logo}
                  alt={idx < activeBrands.length ? `${brand.name} logo` : ""}
                  width={150}
                  height={48}
                  className="h-11 w-auto object-contain"
                />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  {brand.tagline}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
