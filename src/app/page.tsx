import { frameUrl, LIVE_TOUR, ORIGINAL_TOUR } from "@/components/cinematic/tourFrames";
import HeroSection from "@/components/sections/HeroSection";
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
  image: LIVE_TOUR === ORIGINAL_TOUR ? "/images/showroom/cinematic-storefront.webp" : frameUrl(1),
});

// Request the first six pictures while Next loads. A single transferable
// stream lets the worker continue that request without downloading it twice.
const openingScript = `(() => {
  const n = navigator, c = n.connection;
  if (!window.VideoDecoder || !window.Worker || !window.TransformStream ||
      !window.AbortSignal?.timeout || n.hardwareConcurrency < 4 || (n.deviceMemory || 4) < 4 ||
      c?.saveData || /2g/.test(c?.effectiveType) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { readable, writable } = new TransformStream();
  window.__showroomOpening = readable;
  fetch(document.currentScript.dataset.opening, { cache: 'force-cache', signal: AbortSignal.timeout(15000) })
    .then(r => r.ok && r.body ? r.body.pipeTo(writable) : writable.abort())
    .catch(() => writable.abort()).catch(() => {});
})();`;

export default function HomePage() {
  const packs = process.env.NEXT_PUBLIC_SHOWROOM_PACKS;
  return (
    <main className="relative">
      {packs && LIVE_TOUR.startsWith("front-") &&
        <script data-opening={`/showroom/${packs}/002.bin`} dangerouslySetInnerHTML={{ __html: openingScript }} />}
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
    </main>
  );
}
