import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import OffersSection from "@/components/sections/OffersSection";
import ContactSection from "@/components/sections/ContactSection";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Current Offers | Gautam Aircondition",
  description:
    "Check current promotions from Gautam Aircondition or send an enquiry to confirm whether an offer is available.",
  path: "/offers",
});

export default function OffersPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Special Offers", path: "/offers" },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Special Offers" }]} />
        <h1 className="sr-only">Gautam Aircondition Special Offers</h1>
      </div>

      <OffersSection />
      <ContactSection defaultInterest="Current Offers" />
    </main>
  );
}
