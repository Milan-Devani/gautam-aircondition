import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import SectionHeading from "@/components/ui/SectionHeading";
import ContactSection from "@/components/sections/ContactSection";
import { services } from "@/data/services";
import { buildWhatsAppUrl } from "@/data/business";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServiceJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "AC Service Availability & Enquiries | Gautam Aircondition",
  description:
    "Contact Gautam Aircondition to confirm which air-conditioning services are currently available.",
  path: "/services",
});

export default function ServicesPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      {services.map((service) => (
        <JsonLd key={service.id} data={buildServiceJsonLd(service)} />
      ))}

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
        <Breadcrumbs items={[{ label: "Services" }]} />

        <div className="max-w-3xl mb-14">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-ice-blue px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-deep-navy border border-electric-blue/25">
            Complete Cooling Support
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-deep-navy sm:text-5xl leading-[1.1]">
            Complete AC Solutions. One Destination.
          </h1>
          <p className="mt-4 text-lg text-slate-600 leading-relaxed">
            Contact Gautam Aircondition to ask which air-conditioning services are currently available.
          </p>
        </div>

        {services.length > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {services.map((service) => {
            const whatsappHref = buildWhatsAppUrl(
              `Hello Gautam Aircondition, I would like to book ${service.title}.`
            );

            return (
              <article
                key={service.id}
                id={service.slug}
                className="scroll-mt-28 rounded-3xl border border-soft-silver bg-gradient-to-br from-white to-ice-blue/20 p-7 sm:p-8 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <h2 className="text-2xl font-bold text-deep-navy mb-3">
                    {service.title}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
                    {service.detailedDescription}
                  </p>
                  <ul className="space-y-2.5 mb-7">
                    {service.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-2.5 text-sm text-deep-navy font-medium"
                      >
                        <CheckCircle2 className="h-4 w-4 text-electric-blue shrink-0 mt-1" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-soft-silver">
                  <Link
                    href={`/contact?topic=${encodeURIComponent(service.title)}`}
                    className="inline-flex items-center justify-center rounded-full bg-deep-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d2d57] transition-colors"
                  >
                    Book This Service
                  </Link>
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-deep-navy/20 bg-white px-5 py-2.5 text-sm font-semibold text-deep-navy hover:bg-ice-blue/40 transition-colors"
                    >
                      <MessageCircle className="h-4 w-4 text-electric-blue" />
                      <span>WhatsApp Enquiry</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div> : (
          <div className="rounded-3xl border border-soft-silver bg-ice-blue/25 p-8 sm:p-10 text-center">
            <h2 className="text-xl font-bold text-deep-navy">Service details are being confirmed.</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-600">
              Ask the showroom whether it currently provides the AC service you need.
            </p>
            <Link href="/contact?topic=Service%20Availability" className="mt-6 inline-flex items-center rounded-full bg-deep-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0d2d57]">
              Ask About Service Availability
            </Link>
          </div>
        )}
      </section>

      <div className="border-t border-soft-silver">
        <div className="pt-16 text-center px-4">
          <SectionHeading
            eyebrow="Service Booking"
            title="Ask About AC Service Availability"
            description="Send an enquiry to confirm whether the service you need is currently available."
          />
        </div>
        <ContactSection />
      </div>
    </main>
  );
}
