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
  { label: "Categories", value: "Split, Window, Inverter, Commercial, Cassette, and Tower AC" },
  { label: "Consultation", value: "Room dimensions, airflow placement, and tonnage guidance" },
  { label: "Support", value: "Ask directly about installation and maintenance options" },
];

export default function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imageParallaxRef = useRef<HTMLDivElement>(null);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current || !contentRef.current) return;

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

  const citySuffix = businessConfig.contact.city
    ? ` in ${businessConfig.contact.city}`
    : "";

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
                  src="/images/showroom/showroom-hero.jpg"
                  alt="Gautam Aircondition architectural showroom display concept"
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
              title="Comfort begins with clear guidance."
              description={`Gautam Aircondition is an air-conditioning showroom${citySuffix} built to help residential and commercial buyers compare cooling formats before purchasing.`}
            />

            <dl className="mt-8 divide-y divide-rule border-y border-rule">
              {showroomFacts.map((item) => (
                <div
                  key={item.label}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1 py-4 text-sm"
                >
                  <dt className="font-medium text-ink">{item.label}</dt>
                  <dd className="sm:col-span-2 text-ink-2">{item.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <ActionButton href="/products" variant="primary">
                <span>Browse AC categories</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </ActionButton>
              <ActionButton href="/about" variant="secondary">
                <span>About showroom</span>
              </ActionButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
