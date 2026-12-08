import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ContactSection from "@/components/sections/ContactSection";
import { services } from "@/data/services";
import { buildWhatsAppUrl, businessConfig } from "@/data/business";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServiceJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title:
    "AC Sales, Installation, Repairing & AMC Services | Gautam Air Condition",
  description:
    "Professional AC Sales, Split/Cassette/AHU/VRV/VRF/Ducted Installation with complete piping, fast Repairing, and Annual Maintenance Contracts (AMC) in Ankleshwar, Bharuch & Gujarat.",
  path: "/services",
});

export default function ServicesPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
  ];

  return (
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      {services.map((service) => (
        <JsonLd key={service.id} data={buildServiceJsonLd(service)} />
      ))}

      <section className="container-shell pb-16">
        <Breadcrumbs items={[{ label: "Services" }]} />

        <div className="max-w-2xl mb-12">
          <h1 className="text-4xl font-medium tracking-[-0.025em] text-ink sm:text-5xl leading-[1.08]">
            AC Sales, Installation, Repairing &amp; AMC.
          </h1>
          <p className="mt-4 text-lg text-ink-2 leading-relaxed">
            Our 30 trained technicians deliver complete air conditioning support
            across Ankleshwar, Bharuch, and the Gujarat industrial belt — from
            home Split ACs to industrial VRV / VRF, AHU, and ducted systems.
          </p>
        </div>

        {services.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service) => {
              const whatsappHref = buildWhatsAppUrl(
                `Hello ${businessConfig.name}, I would like to book ${service.title}.`
              );

              return (
                <article
                  key={service.id}
                  id={service.slug}
                  className="surface-card scroll-mt-28 p-7 flex flex-col justify-between"
                >
                  <div>
                    <h2 className="text-2xl font-medium text-ink mb-3">
                      {service.title}
                    </h2>
                    <p className="text-sm sm:text-base text-ink-2 leading-relaxed mb-5">
                      {service.detailedDescription}
                    </p>
                    <ul className="space-y-2.5 mb-7">
                      {service.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-2.5 text-sm text-ink"
                        >
                          <CheckCircle2
                            className="h-4 w-4 text-accent shrink-0 mt-1"
                            strokeWidth={1.5}
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-4 border-t border-rule">
                    <Link
                      href={`/contact?topic=${encodeURIComponent(service.title)}`}
                      className="btn-primary text-sm"
                    >
                      Book service
                    </Link>
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary text-sm"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                        <span>WhatsApp enquiry</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="surface-card p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h2 className="text-xl font-medium text-ink">
                Confirm service availability
              </h2>
              <p className="mt-2 max-w-xl text-sm text-ink-2">
                Send your AC type, location, and requirement below so our team
                can confirm scheduling and support.
              </p>
            </div>
            <Link
              href="/contact?topic=Service%20Availability"
              className="btn-primary shrink-0"
            >
              Ask about services
            </Link>
          </div>
        )}
      </section>

      <ContactSection defaultInterest="Installation" />
    </main>
  );
}
