import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import OffersSection from "@/components/sections/OffersSection";
import ContactSection from "@/components/sections/ContactSection";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Showroom Offers & Quotations | Gautam Aircondition",
  description:
    "Ask Gautam Aircondition about current showroom promotions, purchase quotes, and multi-unit cooling packages.",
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
        <h1 className="sr-only">Gautam Aircondition Showroom Offers</h1>
      </div>

      <OffersSection showWhenEmpty={true} />
      <ContactSection defaultInterest="Current Offers" />
    </main>
  );
}
