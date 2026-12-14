"use client";

import { frameUrl, LIVE_TOUR, ORIGINAL_TOUR } from "@/components/cinematic/tourFrames";
import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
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
      className="border-t border-rule bg-paper py-16 lg:py-24"
    >
      <div className="container-shell">
        <div
          ref={contentRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
        >
          <figure className="lg:col-start-7 lg:col-span-6 lg:row-start-1 min-w-0">
            <div className="relative aspect-[5/4] w-full overflow-hidden rounded-panel bg-paper-2">
              <div ref={imageParallaxRef} className="absolute -inset-3">
                <Image
                  // Both showroom sizes are already encoded. Avoid a cold AVIF
                  // conversion on the server as About approaches the viewport.
                  src={LIVE_TOUR === ORIGINAL_TOUR ? "/images/showroom/cinematic-reception.webp" : frameUrl(60, true)}
                  unoptimized={LIVE_TOUR !== ORIGINAL_TOUR}
                  fetchPriority="low"
                  alt="Showroom visualization with the Gautam reception desk, seating, and air conditioner displays"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
            <figcaption className="mt-3 flex flex-wrap justify-between gap-2 border-b border-rule pb-3 text-sm text-muted">
              <span>Gautam showroom visualization</span>
              <span>Ankleshwar &amp; Bharuch</span>
            </figcaption>
          </figure>

          <div className="row-start-1 lg:col-start-1 lg:col-span-6 min-w-0">
            <SectionHeading
              align="left"
              title="Cooling built around your space."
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
        <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-panel border border-rule bg-rule">
          {businessConfig.stats.map((stat, idx) => (
            <div
              key={stat.label}
              className="bg-paper-2 p-4 sm:p-7"
            >
              <p className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-ink tabular-nums">
                <AnimatedCounter value={stat.value} delay={idx * 0.08} />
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
            {businessConfig.sectors.map((sector) => (
              <div key={sector.id} className="border-t border-rule pt-5">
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
            <p className="text-sm font-medium text-[var(--color-on-dark)] mb-2">Vision</p>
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
