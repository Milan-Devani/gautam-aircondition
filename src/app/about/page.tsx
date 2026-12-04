import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import AboutSection from "@/components/sections/AboutSection";
import WhyChooseUsSection from "@/components/sections/WhyChooseUsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Gautam Aircondition | Premium AC Showroom & Cooling Experts",
  description:
    "Learn about Gautam Aircondition — our modern air conditioning showroom, curated residential and commercial AC lineup, and personalized cooling guidance.",
  path: "/about",
});

export default function AboutPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "About Us" }]} />
        <h1 className="sr-only">About Gautam Aircondition</h1>
      </div>

      <AboutSection />
      <WhyChooseUsSection />
      <BrandsSection />
    </main>
  );
}
