"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import {
  Award,
  BadgeIndianRupee,
  Compass,
  Headphones,
  ShieldCheck,
  Snowflake,
  Wrench,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { whyChooseUsBenefits } from "@/data/business";
import { useGsapContext } from "@/hooks/useGsapContext";

const iconMap = {
  ShieldCheck,
  Award,
  Compass,
  BadgeIndianRupee,
  Wrench,
  Headphones,
  Snowflake,
};

export default function WhyChooseUsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current || !gridRef.current) return;

      const items = Array.from(gridRef.current.children);
      if (items.length === 0) return;

      gsap.from(items, {
        opacity: 0,
        y: 22,
        stagger: 0.06,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="why-choose-us"
      ref={sectionRef}
      className="relative py-24 lg:py-32 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="The Gautam Standard"
          title="Why Customers Choose Gautam Aircondition."
          description="Compare product categories, confirm current availability, and ask for verified specifications and pricing before choosing."
          className="mb-14"
        />

        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {whyChooseUsBenefits.map((benefit, idx) => {
            const Icon = iconMap[benefit.iconName];
            const isFeatured = idx === 6;

            return (
              <SpotlightCard
                key={benefit.id}
                className={
                  isFeatured
                    ? "p-6 sm:col-span-2 lg:col-span-3 xl:col-span-2 bg-gradient-to-br from-deep-navy to-[#0c2d57] text-white border-deep-navy"
                    : "p-6"
                }
              >
                <div
                  className={
                    isFeatured
                      ? "mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-electric-blue"
                      : "mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy"
                  }
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3
                  className={
                    isFeatured
                      ? "text-xl font-bold text-white mb-2.5"
                      : "text-xl font-bold text-deep-navy mb-2.5"
                  }
                >
                  {benefit.title}
                </h3>
                <p
                  className={
                    isFeatured
                      ? "text-sm sm:text-base text-ice-blue/85 leading-relaxed max-w-xl"
                      : "text-sm text-slate-600 leading-relaxed"
                  }
                >
                  {benefit.description}
                </p>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
