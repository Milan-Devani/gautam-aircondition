import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import { businessConfig } from "@/data/business";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy | Gautam Aircondition",
  description:
    "Read the Gautam Aircondition privacy policy detailing how enquiry and customer contact details are handled.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy-policy" },
  ];

  return (
    <main className="pt-28 pb-24 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <article className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Privacy Policy" }]} />
        <h1 className="text-4xl font-extrabold text-deep-navy mb-6">
          Privacy Policy
        </h1>
        <div className="space-y-6 text-base text-slate-600 leading-relaxed">
          <p>
            {businessConfig.name} respects your privacy and handles customer information submitted through our website responsibly.
          </p>
          <section>
            <h2 className="text-xl font-bold text-deep-navy mb-2">
              1. Information We Collect
            </h2>
            <p>
              When you submit a product or service enquiry form, we collect your name, phone number, email address, selected product or service interest, and message solely to respond to your request.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-deep-navy mb-2">
              2. How We Use Information
            </h2>
            <p>
              Your contact information is used only to provide product quotations, schedule showroom consultations, coordinate installation or servicing visits, and answer customer support requests. We do not sell or rent personal contact details to third parties.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-deep-navy mb-2">
              3. Analytics &amp; Cookies
            </h2>
            <p>
              If analytics scripts are enabled by the site owner, aggregated traffic metrics may be collected to improve site performance and customer experience.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-deep-navy mb-2">
              4. Contact Regarding Privacy
            </h2>
            <p>
              For requests to update or remove enquiry details, please contact {businessConfig.name} through our{" "}
              <a href="/contact" className="text-electric-blue font-semibold hover:underline">
                contact page
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
