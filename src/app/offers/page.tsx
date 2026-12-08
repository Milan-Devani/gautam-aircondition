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
    <main className="site-content inner-page pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="container-shell route-mast">
        <Breadcrumbs items={[{ label: "Offers" }]} />
        <h1 className="route-title">Project quotes & maintenance plans</h1>
        <p className="route-intro">Ask about AC supply, installation, or ongoing care for a home, workplace, or industrial site.</p>
      </div>

      <OffersSection showWhenEmpty={true} />
      <ContactSection defaultInterest="Current Offers" />
    </main>
  );
}
