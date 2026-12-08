import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import { businessConfig } from "@/data/business";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy | Gautam Air Condition",
  description:
    "Read the Gautam Air Condition privacy policy detailing how enquiry and customer contact details are handled.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy-policy" },
  ];

  return (
    <main className="site-content inner-page pt-28 pb-24 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <article className="container-shell">
        <div className="legal-copy">
          <Breadcrumbs items={[{ label: "Privacy Policy" }]} />
          <h1 className="route-title mb-6">
            Privacy Policy
          </h1>
          <div className="space-y-6 text-base text-ink-2 leading-relaxed border-t border-rule pt-8">
            <p>
              {businessConfig.name} respects your privacy and handles customer information submitted through our website responsibly.
            </p>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                1. Information We Collect
              </h2>
              <p>
                When you submit a product or service enquiry form, we collect your name, phone number, email address, selected product or service interest, and message solely to respond to your request.
              </p>
              <p className="mt-3">
                If you choose location matching and grant browser permission, your location is used to select the nearest branch and verify that selection when you submit. Coordinates are not included in email or WhatsApp notifications or saved by the enquiry handler. You can select a branch manually without sharing your location.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                2. How We Use Information
              </h2>
              <p>
                Your contact information is used only to provide product quotations, schedule showroom consultations, coordinate installation or servicing visits, and answer customer support requests. We do not sell or rent personal contact details to third parties.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                3. Analytics &amp; Cookies
              </h2>
              <p>
                If analytics scripts are enabled by the site owner, aggregated traffic metrics may be collected to improve site performance and customer experience.
              </p>
            </section>
            <section>
              <h2 className="font-display text-xl font-medium text-ink mb-2">
                4. Contact Regarding Privacy
              </h2>
              <p>
                For requests to update or remove enquiry details, please contact {businessConfig.name} through our{" "}
                <a href="/contact" className="text-accent font-medium underline underline-offset-4 hover:text-accent-hi">
                  contact page
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
