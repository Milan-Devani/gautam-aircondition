"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import { useGsapContext } from "@/hooks/useGsapContext";
import { businessConfig } from "@/data/business";

const showroomHighlights = [
  "Browse AC categories and ask about current models",
  "Confirm specifications, pricing, and availability before purchase",
  "Ask the showroom which services are currently available",
];

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current) return;

      if (contentRef.current) {
        gsap.from(contentRef.current, {
          opacity: 0,
          y: 28,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            once: true,
          },
        });
      }

      if (imageRef.current) {
        gsap.from(imageRef.current, {
          opacity: 0,
          scale: 0.96,
          y: 24,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            once: true,
          },
        });
      }
    },
    { scope: sectionRef }
  );

  const citySuffix = businessConfig.contact.city
    ? ` in ${businessConfig.contact.city}`
    : "";

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative py-24 lg:py-32 bg-white overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div ref={contentRef} className="lg:col-span-6">
            <SectionHeading
              align="left"
              eyebrow="About Gautam Aircondition"
              title="Comfort Begins With Gautam Aircondition."
            />

            <div className="mt-6 space-y-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              <p>
                <strong className="font-semibold text-deep-navy">Gautam Aircondition</strong> is an air-conditioning showroom and AC solutions provider{citySuffix}.
              </p>
              <p>
                Browse the listed air-conditioner categories and contact the showroom to confirm current products, brands, and availability.
              </p>
              <p>
                Product specifications, pricing, stock, and service options vary. Confirm the details for your selected model directly before making a purchase.
              </p>
            </div>

            <ul className="mt-7 space-y-3">
              {showroomHighlights.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm sm:text-base text-deep-navy font-medium">
                  <CheckCircle2 className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-9 flex flex-wrap gap-3.5">
              <ActionButton href="/products" variant="dark">
                <span>Browse AC Catalog</span>
                <ArrowRight className="h-4 w-4" />
              </ActionButton>
              <ActionButton href="/about" variant="outline">
                <span>About Our Showroom</span>
              </ActionButton>
            </div>
          </div>

          <div ref={imageRef} className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] shadow-glass border border-soft-silver bg-ice-blue/40">
              <Image
                src="/images/showroom/showroom-hero.jpg"
                alt="Illustrative air-conditioning showroom concept"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-[220ms] ease-[var(--ease-out)] hover:scale-[1.015]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep-navy/45 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 glass-dark rounded-2xl p-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-electric-blue">
                  Showroom Concept
                </p>
                <p className="mt-1 text-sm text-ice-blue/90">
                  An illustrative scene. Confirm actual showroom details and product availability directly.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
