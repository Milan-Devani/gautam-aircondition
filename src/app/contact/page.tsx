import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ContactSection from "@/components/sections/ContactSection";
import { verifiedReviews } from "@/data/testimonials";
import {
  buildBreadcrumbJsonLd,
  buildLocalBusinessJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact Gautam Aircondition | Product & Business Enquiries",
  description:
    "Send Gautam Aircondition an enquiry to confirm current product availability, pricing, showroom location, or other business details.",
  path: "/contact",
});

export default function ContactPage({
  searchParams,
}: {
  searchParams?: { topic?: string; service?: string };
}) {
  const defaultInterest = searchParams?.topic || searchParams?.service || "";
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Contact Us", path: "/contact" },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildLocalBusinessJsonLd(verifiedReviews)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />
        <h1 className="sr-only">Contact Gautam Aircondition</h1>
      </div>

      <ContactSection defaultInterest={defaultInterest} />
    </main>
  );
}
