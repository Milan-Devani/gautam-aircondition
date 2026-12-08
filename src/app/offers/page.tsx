import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import OffersSection from "@/components/sections/OffersSection";
import ContactSection from "@/components/sections/ContactSection";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Project Quotations & AMC Packages | Gautam Air Condition",
  description:
    "Request residential AC quotes, commercial VRV / VRF & ducted project pricing, or industrial Annual Maintenance Contracts (AMC) from Gautam Air Condition in Ankleshwar & Bharuch.",
  path: "/offers",
});

export default function OffersPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Offers", path: "/offers" },
  ];

  return (
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="container-shell">
        <Breadcrumbs items={[{ label: "Offers" }]} />
        <h1 className="sr-only">
          Gautam Air Condition Project Quotations &amp; AMC Packages
        </h1>
      </div>

      <OffersSection showWhenEmpty={true} />
      <ContactSection defaultInterest="Current Offers" />
    </main>
  );
}
