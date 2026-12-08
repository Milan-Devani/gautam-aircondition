import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import AboutSection from "@/components/sections/AboutSection";
import WhyChooseUsSection from "@/components/sections/WhyChooseUsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import TestimonialsSection from "@/components/sections/TestimonialsSection";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title:
    "About Gautam Air Condition | Est. 2018 · Ankleshwar & Bharuch HVAC Specialists",
  description:
    "Learn about Gautam Air Condition (Est. 2018): 30 trained technicians, 4000+ happy clients, 156+ projects across Commercial, Industrial, Residential & Duct Systems in Ankleshwar, Bharuch, and Gujarat.",
  path: "/about",
});

export default function AboutPage() {
  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
  ];

  return (
    <main className="site-content inner-page pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildOrganizationJsonLd()} />

      <div className="container-shell route-mast">
        <Breadcrumbs items={[{ label: "About Us" }]} />
        <h1 className="route-title">The people behind your cooling</h1>
        <p className="route-intro">Meet the team serving homes, businesses, and industrial sites across Ankleshwar and Bharuch.</p>
      </div>

      <AboutSection />
      <WhyChooseUsSection />
      <BrandsSection />
      <TestimonialsSection />
    </main>
  );
}
