import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import { businessConfig } from "@/data/business";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Terms & Conditions | Gautam Air Condition",
  description:
    "Review the Gautam Air Condition website terms and conditions for product enquiries, quotations, and servicing requests.",
  path: "/terms",
});

export default function TermsPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Terms & Conditions", path: "/terms" },
  ];

  return (
    <main className="pt-28 pb-24 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <article className="container-shell">
        <div className="max-w-3xl">
          <Breadcrumbs items={[{ label: "Terms & Conditions" }]} />
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink mb-6">
            Terms &amp; Conditions
          </h1>
          <div className="space-y-6 text-base text-ink-2 leading-relaxed border-t border-rule pt-8">
            <p>
              By accessing the {businessConfig.name} website, you agree to the following terms governing product information and service enquiries.
            </p>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                1. Product Information &amp; Quotations
              </h2>
              <p>
                Product categories, model series, and illustrations are provided for showroom exploration. Final pricing, exact model availability, installation scope, and manufacturer warranty terms are confirmed directly at the showroom prior to purchase.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                2. Installation &amp; Service Bookings
              </h2>
              <p>
                All installation, repair, gas refilling, and maintenance bookings submitted online are subject to site inspection and technician schedule confirmation.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                3. Trademarks &amp; Brand Names
              </h2>
              <p>
                All manufacturer names and brand marks displayed on this website remain the property of their respective owners and are used strictly for product identification.
              </p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
