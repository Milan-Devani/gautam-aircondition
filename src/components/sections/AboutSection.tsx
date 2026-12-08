"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import { useGsapContext } from "@/hooks/useGsapContext";
import { businessConfig } from "@/data/business";

const showroomFacts = [
  {
    label: "Coverage",
    value: "Ankleshwar, Bharuch & the wider Gujarat industrial belt",
  },
  {
    label: "Services",
    value: "AC Sales, Installation, Repairing & Annual Maintenance Contracts (AMC)",
  },
  {
    label: "Systems",
    value:
      "Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Package, VRV / VRF, AHU & Chillers",
  },
];

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imageParallaxRef = useRef<HTMLDivElement>(null);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current || !contentRef.current)
        return;

      gsap.from(contentRef.current, {
        opacity: 0,
        y: 12,
        duration: 0.3,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 95%",
          once: true,
        },
      });

      if (imageParallaxRef.current) {
        gsap.fromTo(
          imageParallaxRef.current,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      }
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="about"
      ref={sectionRef}
      className="border-t border-rule bg-paper-2 py-20 lg:py-28"
    >
      <div className="container-shell">
        <div
          ref={contentRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
        >
          <div className="lg:col-span-6 min-w-0">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card border border-rule bg-paper-2">
              <div ref={imageParallaxRef} className="absolute -inset-3">
                <Image
                  src="/images/showroom/cinematic-reception.webp"
                  alt="Showroom visualization with the Gautam reception desk, seating, and air conditioner displays"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0">
            <SectionHeading
              align="left"
              title="The Total Cooling Solution since 2018."
              description={businessConfig.aboutSummary[0]}
            />

            <p className="mt-4 text-sm sm:text-base text-ink-2 leading-relaxed">
              {businessConfig.aboutSummary[1]}
            </p>

            <dl className="mt-7 divide-y divide-rule border-y border-rule">
              {showroomFacts.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-3.5 text-sm"
                >
                  <dt className="font-medium text-ink">{item.label}</dt>
                  <dd className="sm:col-span-2 text-ink-2">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <ActionButton href="/products" variant="primary">
                <span>Explore AC systems</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </ActionButton>
              <ActionButton href="/about" variant="secondary">
                <span>Company profile</span>
              </ActionButton>
            </div>
          </div>
        </div>

        {/* Key Company Metrics */}
        <div className="mt-14 pt-12 border-t border-rule grid grid-cols-2 lg:grid-cols-4 gap-5">
          {businessConfig.stats.map((stat) => (
            <div
              key={stat.label}
              className="surface-card p-6 flex flex-col justify-between"
            >
              <p className="font-mono text-3xl sm:text-4xl font-medium tracking-tight text-accent tabular-nums">
                {stat.value}
              </p>
              <div className="mt-3">
                <p className="text-base font-medium text-ink">
                  {stat.aboutLabel}
                </p>
                <p className="mt-1 text-xs text-muted">{stat.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Sectors We Serve */}
        <div className="mt-12 pt-12 border-t border-rule">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
            <div>
              <h3 className="text-2xl font-medium tracking-tight text-ink">
                Sectors we serve
              </h3>
              <p className="mt-1 text-sm text-ink-2">
                Tailored climate engineering across commercial, industrial,
                residential, and centralised ducted spaces.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {businessConfig.sectors.map((sector, idx) => (
              <div key={sector.id} className="surface-card p-6">
                <p className="font-mono text-xs text-muted tabular-nums mb-3">
                  0{idx + 1}
                </p>
                <h4 className="text-lg font-medium text-ink">{sector.title}</h4>
                <p className="mt-2 text-sm text-ink-2 leading-relaxed">
                  {sector.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Vision & Mission */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card p-7 bg-ink text-plate border-ink-2">
            <p className="text-xs font-medium text-accent mb-2">Vision</p>
            <p className="text-sm sm:text-base text-paper-2 leading-relaxed">
              {businessConfig.vision}
            </p>
          </div>
          <div className="surface-card p-7">
            <p className="text-xs font-medium text-accent mb-2">Mission</p>
            <p className="text-sm sm:text-base text-ink-2 leading-relaxed">
              {businessConfig.mission}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
