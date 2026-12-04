"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ServiceCard from "@/components/ui/ServiceCard";
import ActionButton from "@/components/ui/ActionButton";
import { services } from "@/data/services";
import { useGsapContext } from "@/hooks/useGsapContext";

export default function ServicesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current || !cardsRef.current) return;

      const cards = Array.from(cardsRef.current.children);
      if (cards.length === 0) return;

      gsap.from(cards, {
        opacity: 0,
        y: 24,
        scale: 0.97,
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
      id="services"
      ref={sectionRef}
      className="relative py-24 lg:py-32 bg-gradient-to-b from-white via-ice-blue/45 to-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="AC Services"
          title="Complete AC Solutions. One Destination."
          description="Contact Gautam Aircondition to confirm which AC services are currently available."
          className="mb-14"
        />

        <div
          ref={cardsRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {services.length > 0 ? services.map((service) => (
            <ServiceCard key={service.id} service={service} />
          )) : (
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 rounded-3xl border border-soft-silver bg-white p-8 sm:p-10 text-center shadow-sm">
              <h3 className="text-xl font-bold text-deep-navy">Ask About Service Availability</h3>
              <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600">
                Service details will appear here once confirmed. Contact the showroom to ask about your AC and the support currently offered.
              </p>
            </div>
          )}
        </div>

        <div className="mt-12 text-center">
          <ActionButton href={services.length > 0 ? "/services" : "/contact?topic=Service%20Availability"} variant="dark">
            <span>{services.length > 0 ? "Explore Full Service Guide" : "Ask About Services"}</span>
            <ArrowRight className="h-4 w-4" />
          </ActionButton>
        </div>
      </div>
    </section>
  );
}
