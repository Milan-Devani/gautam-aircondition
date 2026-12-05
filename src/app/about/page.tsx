import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import AboutSection from "@/components/sections/AboutSection";
import WhyChooseUsSection from "@/components/sections/WhyChooseUsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Gautam Aircondition | AC Showroom & Cooling Guidance",
  description:
    "Learn about Gautam Aircondition, our residential and commercial air-conditioning categories, and how to confirm stocked models.",
  path: "/about",
});

export default function AboutPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
  ];

  return (
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="container-shell">
        <Breadcrumbs items={[{ label: "About Us" }]} />
        <h1 className="sr-only">About Gautam Aircondition</h1>
      </div>

      <AboutSection />
      <WhyChooseUsSection />
      <BrandsSection />
    </main>
  );
}
