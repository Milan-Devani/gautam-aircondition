import { frameUrl, LIVE_TOUR, ORIGINAL_TOUR, MOBILE_PACKS, PHONE_MEDIA, MOBILE_MEDIA, PORTRAIT, PORTRAIT_MEDIA, portraitUrl } from "@/components/cinematic/tourFrames";
import TourIntro from "@/components/cinematic/TourIntro";
import { packetCache } from "@/components/cinematic/tourPackets.mjs";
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

// Start both entrance packets while Next loads. Transfer the streams to the
// worker so it can start decoding before the rest of either response arrives.
const openingScript = `(() => {
  const n = navigator, c = n.connection;
  const script = document.currentScript, options = script.dataset;
  if (options.native && matchMedia(options.native).matches) {
    // Begin the first portrait packet during hydration. Avoid competing
    // with the poster on constrained links or on a restored deep scroll.
    if (options.opening && matchMedia(options.upright).matches &&
        window.Worker && window.TransformStream && window.createImageBitmap && window.AbortSignal?.timeout &&
        !c?.saveData && !/2g|3g/.test(c?.effectiveType) && !location.hash && !scrollY &&
        !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const { readable, writable } = new TransformStream();
      window.__portraitOpening = readable;
      const saved = async () => {
        try { return await caches.match(options.opening,{cacheName:options.portraitCache}); }
        catch { return undefined; }
      };
      saved().then(hit=>hit || fetch(options.opening, {cache:'force-cache',priority:'low',signal:AbortSignal.timeout(12000)}))
        .then(r => r.ok && r.body ? r.body.pipeTo(writable) : writable.abort())
        .catch(() => writable.abort()).catch(() => {});
    }
    return;
  }
  const phone = options.mobile && matchMedia(options.media).matches;
  const folder = phone ? options.mobile : options.packs;
  const cacheName = phone ? options.mobileCache : options.cacheName;
  if (!window.VideoDecoder || !window.Worker || !window.TransformStream ||
      !window.AbortSignal?.timeout || (!phone && (n.hardwareConcurrency < 2 || (n.deviceMemory || 4) < 2)) ||
      c?.saveData || /2g/.test(c?.effectiveType) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let warm = false;
  try { warm = Date.now() - Number(localStorage.getItem(cacheName)) < 86400000; } catch {}
  if (!warm && !location.hash && !scrollY && !document.hidden) {
    // Start before hydration. Dismiss on intent even if the app is still loading.
    options.tourStart = 'true';
    const events = ['wheel','touchmove','scroll','keydown','click','pagehide','tour-ready'];
    const end = () => {
      delete options.tourStart;
      events.forEach(type => window.removeEventListener(type, end, true));
      clearTimeout(timer);
    };
    const timer = setTimeout(end, 4000);
    events.forEach(type => window.addEventListener(type, end, {capture:true, passive:true}));
  }
  async function read(url, priority) {
    try {
      const saved = await caches.match(url, { cacheName });
      if (saved) return saved;
    } catch { /* Storage may be disabled. */ }
    return fetch(url, { cache: 'force-cache', priority, signal: AbortSignal.timeout(120000) });
  }
  window.__showroomOpening = { folder, streams: ['002','008'].map((id, i) => {
    const url = '/showroom/' + folder + '/' + id + '.bin';
    const { readable, writable } = new TransformStream();
    read(url, i ? 'low' : 'auto')
      .then(r => r.ok && r.body ? r.body.pipeTo(writable) : writable.abort())
      .catch(() => writable.abort()).catch(() => {});
    return readable;
  })};
})();`;

export default function HomePage() {
  const packs = process.env.NEXT_PUBLIC_SHOWROOM_PACKS;
  return (
    <main className="relative">
      {packs && LIVE_TOUR.startsWith("front-") &&
        <>
          <script suppressHydrationWarning data-packs={packs} data-mobile={MOBILE_PACKS} data-media={PHONE_MEDIA}
            data-native={PORTRAIT ? MOBILE_MEDIA : undefined}
            data-upright={PORTRAIT_MEDIA}
            data-portrait-cache={PORTRAIT ? "showroom-"+PORTRAIT : undefined}
            data-opening={PORTRAIT.startsWith("portrait-mobile720-") ? portraitUrl(2,720).replace(".webp",".bin") : undefined}
            data-cache-name={packetCache(packs)} data-mobile-cache={packetCache(MOBILE_PACKS)}
            dangerouslySetInnerHTML={{ __html: openingScript }} />
          <TourIntro />
        </>}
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
