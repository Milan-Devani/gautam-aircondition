"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { offers } from "@/data/offers";
import { buildWhatsAppUrl } from "@/data/business";

export default function OffersSection({
  showWhenEmpty = false,
}: {
  showWhenEmpty?: boolean;
}) {
  const activeOffers = offers.filter((offer) => offer.isActive);

  if (activeOffers.length === 0 && !showWhenEmpty) {
    return null;
  }

  return (
    <section
      id="offers"
      className="border-t border-rule bg-paper py-20 lg:py-28"
    >
      <div className="container-shell">
        <SectionHeading
          align="left"
          title="Find the right plan for your project."
          description="Discuss residential Split ACs, commercial installations, and industrial maintenance with our local team."
          className="mb-10"
        />

        {activeOffers.length > 0 ? (
          <div data-reveal className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeOffers.map((offer) => {
              const whatsappHref = buildWhatsAppUrl(
                `Hello Gautam Air Condition, I would like details on: ${offer.enquiryTopic}.`
              );
              return (
                <article
                  key={offer.id}
                  className="surface-card surface-card-interactive flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-rule bg-paper-2">
                      <Image
                        data-skeleton-image="loading"
                        src={offer.image}
                        alt={offer.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <p className="text-xs font-medium text-accent mb-2">
                        {offer.badge}
                      </p>
                      <h3 className="text-xl font-medium text-ink mb-2">
                        {offer.title}
                      </h3>
                      <p className="text-sm text-ink-2 leading-relaxed">
                        {offer.description}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-rule px-6 py-4">
                    <a
                      href={
                        whatsappHref ||
                        `/contact?topic=${encodeURIComponent(offer.enquiryTopic)}`
                      }
                      target={whatsappHref ? "_blank" : undefined}
                      rel={whatsappHref ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent transition-colors duration-150"
                    >
                      <span>{offer.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div data-reveal className="surface-card p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h3 className="text-xl font-medium text-ink mb-1">
                Request project &amp; AMC pricing
              </h3>
              <p className="text-sm text-ink-2 max-w-xl">
                Contact our Ankleshwar or Bharuch branch for current AC pricing, multi-unit VRV / VRF quotations, and Annual Maintenance Contracts (AMC).
              </p>
            </div>
            <Link
              href="/contact?topic=Current%20Offers"
              className="btn-primary shrink-0"
            >
              <span>Ask about offers</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
