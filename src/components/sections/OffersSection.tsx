"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ArrowRight, Tag } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { offers } from "@/data/offers";
import { buildWhatsAppUrl } from "@/data/business";
import { useGsapContext } from "@/hooks/useGsapContext";

export default function OffersSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  const activeOffers = offers.filter((offer) => offer.isActive);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !sectionRef.current || !cardsRef.current) return;

      const cards = Array.from(cardsRef.current.children);
      if (cards.length === 0) return;

      gsap.from(cards, {
        opacity: 0,
        y: 22,
        stagger: 0.08,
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
      id="offers"
      ref={sectionRef}
      className="relative py-24 lg:py-32 bg-gradient-to-b from-ice-blue/50 via-ice-blue/25 to-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Showroom Promotions"
          title="Cool Comfort. Special Deals."
          description="Current offers are published here when Gautam Aircondition confirms them. Contact the showroom to ask about active promotions."
          className="mb-14"
        />

        {activeOffers.length > 0 ? <div
          ref={cardsRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
        >
          {activeOffers.map((offer) => {
            const whatsappHref = buildWhatsAppUrl(
              `Hello Gautam Aircondition, I would like details on: ${offer.enquiryTopic}.`
            );
            return (
              <SpotlightCard key={offer.id} interactive className="flex flex-col overflow-hidden group">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-deep-navy">
                  <Image
                    src={offer.image}
                    alt={offer.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-[220ms] ease-[var(--ease-out)] group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-deep-navy/60 via-transparent to-transparent" />
                  <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md px-3 py-1 text-xs font-semibold text-deep-navy">
                    <Tag className="h-3 w-3 text-electric-blue" />
                    {offer.badge}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="text-xl font-bold text-deep-navy mb-2.5 group-hover:text-electric-blue transition-colors">
                      {offer.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-6">
                      {offer.description}
                    </p>
                  </div>

                  <a
                    href={
                      whatsappHref ||
                      `/contact?topic=${encodeURIComponent(offer.enquiryTopic)}`
                    }
                    target={whatsappHref ? "_blank" : undefined}
                    rel={whatsappHref ? "noopener noreferrer" : undefined}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-deep-navy transition-colors duration-150 hover:text-electric-blue"
                  >
                    <span>{offer.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </SpotlightCard>
            );
          })}
        </div> : (
          <div className="rounded-3xl border border-soft-silver bg-white p-8 sm:p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-deep-navy">No current offers are listed.</p>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
              Ask the showroom whether a promotion is currently available for the product or service you are interested in.
            </p>
            <a href="/contact?topic=Current%20Offers" className="button-feedback mt-6 inline-flex items-center gap-2 rounded-full bg-deep-navy px-6 py-3 text-sm font-semibold text-white hover:bg-[#0d2d57]">
              <span>Ask About Current Offers</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
