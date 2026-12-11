import HeroSection from "@/components/sections/HeroSection";
import { SHOWROOM_POSTER } from "@/components/cinematic/ShowroomPhotos";
import AboutSection from "@/components/sections/AboutSection";
import ServicesSection from "@/components/sections/ServicesSection";
import ProductsSection from "@/components/sections/ProductsSection";
import SmartCoolingSection from "@/components/sections/SmartCoolingSection";
import OffersSection from "@/components/sections/OffersSection";
import WhyChooseUsSection from "@/components/sections/WhyChooseUsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import TestimonialsSection from "@/components/sections/TestimonialsSection";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import JsonLd from "@/components/ui/JsonLd";
import { verifiedReviews } from "@/data/testimonials";
import { products } from "@/data/products";
import {
  buildFaqJsonLd,
  buildLocalBusinessJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductListJsonLd,
  buildWebsiteJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title:
    "Gautam Air Condition | AC Sales, Installation, Repairing & AMC in Ankleshwar & Bharuch",
  description:
    "Established in 2018, Gautam Air Condition offers AC Sales, Installation, Repairing & AMC across Ankleshwar, Bharuch & Gujarat. Split, Cassette, Ducted, Package, VRV / VRF & Air Cooled Chiller systems across 12 leading brands.",
  path: "/",
  image: SHOWROOM_POSTER,
});

export default function HomePage() {
  return (
    <main className="relative">
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <JsonLd data={buildLocalBusinessJsonLd(verifiedReviews)} />
      <JsonLd
        data={buildProductListJsonLd(
          products,
          "Air Conditioning Systems — Gautam Air Condition",
          "/products"
        )}
      />
      <JsonLd data={buildFaqJsonLd()} />

      <HeroSection />
      <div className="site-content home-content">
        <AboutSection />
        <ServicesSection />
        <ProductsSection />
        <OffersSection />
        <SmartCoolingSection />
        <BrandsSection />
        <TestimonialsSection />
        <WhyChooseUsSection />
        {/* <FaqSection /> */}
        <ContactSection />
      </div>
    </main>
  );
}
