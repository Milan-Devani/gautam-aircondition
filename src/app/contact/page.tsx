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
  title:
    "Contact Gautam Air Condition | Ankleshwar & Bharuch Branch Enquiries",
  description:
    "Contact Gautam Air Condition in Ankleshwar (Crystal Plaza, Valiya Road, +91 97248 24327) or Bharuch (Bhagvati Enclave, Near ABC Circle, +91 81413 61515) for AC Sales, Installation, Repairing & AMC.",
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
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildLocalBusinessJsonLd(verifiedReviews)} />

      <div className="container-shell">
        <Breadcrumbs items={[{ label: "Contact Us" }]} />
        <h1 className="sr-only">
          Contact Gautam Air Condition — Ankleshwar &amp; Bharuch Branches
        </h1>
      </div>

      <ContactSection defaultInterest={defaultInterest} />
    </main>
  );
}
