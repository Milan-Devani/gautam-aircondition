"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ServiceCard from "@/components/ui/ServiceCard";
import ActionButton from "@/components/ui/ActionButton";
import { services } from "@/data/services";

const consultationTopics = [
  {
    title: "Room sizing and model selection",
    description:
      "Share your room dimensions, ceiling height, and sun exposure to get suitable AC category recommendations.",
    topic: "Product Availability",
  },
  {
    title: "Showroom quotations and availability",
    description:
      "Confirm stocked brands, tonnage variants, energy ratings, and current pricing before visiting.",
    topic: "Current Offers",
  },
  {
    title: "Installation and service enquiries",
    description:
      "Check which installation, maintenance, cleaning, or repair services are currently supported for your location.",
    topic: "Service Availability",
  },
];

export default function ServicesSection() {
  return (
    <section
      id="services"
      className="border-t border-rule bg-paper py-20 lg:py-28"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4">
            <SectionHeading
              align="left"
              title="Care for every stage of your AC."
              description="Get help choosing, installing, repairing, or maintaining your AC in Ankleshwar, Bharuch, and the Gujarat industrial belt."
            />
            <div className="mt-6">
              <ActionButton
                href={
                  services.length > 0
                    ? "/services"
                    : "/contact?topic=Service%20Availability"
                }
                variant="secondary"
              >
                <span>
                  {services.length > 0
                    ? "All service details"
                    : "Ask about services"}
                </span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </ActionButton>
            </div>
          </div>

          <div data-reveal className="lg:col-span-8">
            {services.length > 0 ? (
              <div className="divide-y divide-rule border-y border-rule">
                {services.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-rule border-y border-rule">
                {consultationTopics.map((item, idx) => (
                  <div
                    key={item.title}
                    className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 py-6"
                  >
                    <div className="sm:col-span-1 font-mono text-xs text-muted tabular-nums">
                      0{idx + 1}
                    </div>
                    <div className="sm:col-span-4">
                      <h3 className="text-lg font-medium text-ink">
                        {item.title}
                      </h3>
                    </div>
                    <div className="sm:col-span-5">
                      <p className="text-sm text-ink-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <div className="sm:col-span-2 sm:text-right">
                      <Link
                        href={`/contact?topic=${encodeURIComponent(item.topic)}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hi transition-colors duration-150"
                      >
                        <span>Enquire</span>
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
