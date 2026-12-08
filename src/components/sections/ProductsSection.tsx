"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/ui/ProductCard";
import ActionButton from "@/components/ui/ActionButton";
import LoadingScreen from "@/components/ui/LoadingScreen";
import type { GalleryModelType } from "@/components/three/ProductGalleryCanvas";
import {
  getCategorySlug,
  productCategories,
  products,
  type ProductCategory,
} from "@/data/products";
import { useGsapContext } from "@/hooks/useGsapContext";
import { useWindowSize } from "@/hooks/useWindowSize";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const ProductGalleryCanvas = dynamic(
  () => import("@/components/three/ProductGalleryCanvas"),
  {
    ssr: false,
    loading: () => (
      <LoadingScreen progress={30} label="Loading 3D product gallery" />
    ),
  }
);

const GALLERY_SYSTEMS: Array<{
  id: GalleryModelType;
  category: ProductCategory;
  summary: string;
  specNote: string;
}> = [
  {
    id: "split",
    category: "Split AC",
    summary:
      "Quiet to run and free of large motors, ideal for bedrooms and study areas across Daikin, O General, Mitsubishi Heavy Duty, Panasonic, Cruise, Midea & Blue Star.",
    specNote: "1.0 TR to 3.0 TR · Homes, bedrooms & offices",
  },
  {
    id: "cassette",
    category: "Cassette AC",
    summary:
      "1-Way wind-free micro-hole cooling and 4-Way ceiling distribution fitted neatly with the latest fan technology.",
    specNote: "1.5 TR to 4.0 TR · Showrooms, halls, offices & restaurants",
  },
  {
    id: "tower",
    category: "Package AC",
    summary:
      "Floor Mounted Package AC units delivering fast, affordable installation and powerful temperature control for large spaces.",
    specNote: "5.5 TR to 22.0 TR · Commercial & industrial spaces",
  },
];

interface ProductsSectionProps {
  initialCategory?: string;
  showAllLink?: boolean;
}

const categoryCatalogGuide: Record<
  ProductCategory,
  { summary: string; fit: string; image: string }
> = {
  "Split AC": {
    summary:
      "Quiet wall-mounted units from 1.0 TR to 3.0 TR across 7 leading brands.",
    fit: "Bedrooms, study areas, living rooms",
    image: "/images/ac/split-ac.jpg",
  },
  "Cassette AC": {
    summary:
      "1-Way wind-free and 4-Way ceiling cassette units from 1.5 TR to 4.0 TR.",
    fit: "Offices, shops, showrooms, halls & restaurants",
    image: "/images/ac/cassette-ac.jpg",
  },
  "Ducted AC": {
    summary:
      "Ceiling Mounted Concealed (1.5–4.0 TR) and Ductable (5.5–22 TR) systems.",
    fit: "Homes, bungalows, large residences & factories",
    image: "/images/ac/commercial-ac.jpg",
  },
  "Package AC": {
    summary:
      "Floor Mounted Package units (5.5 TR to 22.0 TR) with fast, affordable installation.",
    fit: "Commercial halls, retail floors & plants",
    image: "/images/ac/tower-ac.jpg",
  },
  "VRV & VRF Systems": {
    summary:
      "Multi-zone variable refrigerant flow where one outdoor unit serves many indoor zones.",
    fit: "Bungalows, offices and industry",
    image: "/images/ac/commercial-ac.jpg",
  },
  "Chiller Systems": {
    summary:
      "Air Cooled Chiller units with uniform propeller fan airflow over finned coils.",
    fit: "Large buildings, plants and process cooling",
    image: "/images/ac/commercial-ac.jpg",
  },
};

export default function ProductsSection({
  initialCategory = "all",
  showAllLink = true,
}: ProductsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [gallerySystem, setGallerySystem] = useState<GalleryModelType>("split");

  const { width } = useWindowSize();
  const reducedMotion = useReducedMotion();
  const activeGalleryItem =
    GALLERY_SYSTEMS.find((item) => item.id === gallerySystem) ||
    GALLERY_SYSTEMS[0];

  const visibleCategories = useMemo(() => {
    if (selectedCategory === "all") return productCategories;
    return productCategories.filter((cat) => cat === selectedCategory);
  }, [selectedCategory]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      return (
        selectedCategory === "all" || product.category === selectedCategory
      );
    });
  }, [selectedCategory]);

  useGsapContext(
    (_ctx, { prefersReducedMotion }) => {
      if (prefersReducedMotion || !gridRef.current) return;

      const items = Array.from(gridRef.current.children);
      if (items.length === 0) return;

      gsap.from(items, {
        opacity: 0,
        y: 12,
        stagger: 0.04,
        duration: 0.3,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
    },
    { scope: sectionRef, dependencies: [selectedCategory] }
  );

  return (
    <section
      id="products"
      ref={sectionRef}
      className="border-t border-rule bg-paper-2 py-20 lg:py-28"
    >
      <div className="container-shell">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <SectionHeading
            align="left"
            title="Complete AC Collection."
            description="Explore Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Floor Package, VRV / VRF, and Air Cooled Chiller systems supplied and installed across Ankleshwar and Bharuch."
          />

          {showAllLink && (
            <ActionButton
              href="/products"
              variant="secondary"
              className="self-start"
            >
              <span>Full catalog page</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </ActionButton>
          )}
        </div>

        {/* Interactive 3D System Gallery */}
        <div className="mb-12 overflow-hidden rounded-panel border border-rule bg-plate">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 relative h-[280px] sm:h-[340px] w-full bg-paper border-b lg:border-b-0 lg:border-r border-rule">
              <div className="absolute inset-0">
                <ProductGalleryCanvas
                  modelType={gallerySystem}
                  reducedMotion={reducedMotion}
                  isMobile={width < 640}
                />
              </div>
              <span className="pointer-events-none absolute bottom-3 left-4 text-xs text-muted">
                Drag to rotate 3D format
              </span>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 space-y-5">
              <div
                role="group"
                aria-label="3D AC form selector"
                className="flex flex-wrap gap-2"
              >
                {GALLERY_SYSTEMS.map((sys) => {
                  const active = sys.id === gallerySystem;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => setGallerySystem(sys.id)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-control px-3.5 py-2 text-xs font-medium",
                        active
                          ? "bg-ink text-plate"
                          : "border border-rule bg-paper-2 text-ink-2 hover:text-ink"
                      )}
                    >
                      {sys.category}
                    </button>
                  );
                })}
              </div>

              <div>
                <h3 className="text-2xl font-medium text-ink">
                  {activeGalleryItem.category}
                </h3>
                <p className="mt-2 text-sm text-ink-2 leading-relaxed">
                  {activeGalleryItem.summary}
                </p>
                <p className="mt-3 text-xs text-muted">
                  Specifications: {activeGalleryItem.specNote}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/products/category/${getCategorySlug(
                    activeGalleryItem.category
                  )}`}
                  className="btn-primary text-sm"
                >
                  <span>Explore {activeGalleryItem.category}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
                <Link
                  href={`/contact?topic=${encodeURIComponent(
                    activeGalleryItem.category
                  )}`}
                  className="btn-secondary text-sm"
                >
                  <span>Enquire</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={selectedCategory === "all"}
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "rounded-control px-4 py-2 text-sm font-medium transition-colors duration-150",
              selectedCategory === "all"
                ? "bg-ink text-plate"
                : "border border-rule bg-plate text-ink-2 hover:text-ink"
            )}
          >
            All systems
          </button>
          {productCategories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "rounded-control px-4 py-2 text-sm font-medium transition-colors duration-150",
                selectedCategory === category
                  ? "bg-accent text-accent-ink"
                  : "border border-rule bg-plate text-ink-2 hover:text-ink"
              )}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Render ProductCards when stocked, otherwise show category guide */}
        {products.length === 0 ? (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {visibleCategories.map((category) => {
              const guide = categoryCatalogGuide[category];
              const slug = getCategorySlug(category);

              return (
                <article
                  key={category}
                  className="surface-card surface-card-interactive flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <Link
                      href={`/products/category/${slug}`}
                      className="relative block aspect-[16/10] w-full overflow-hidden border-b border-rule bg-paper-2"
                    >
                      <Image
                        src={guide.image}
                        alt={`${category} overview`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </Link>

                    <div className="p-6">
                      <h3 className="text-xl font-medium text-ink mb-2">
                        <Link
                          href={`/products/category/${slug}`}
                          className="hover:text-accent transition-colors duration-150"
                        >
                          {category}
                        </Link>
                      </h3>
                      <p className="text-sm text-ink-2 leading-relaxed mb-4">
                        {guide.summary}
                      </p>
                      <p className="text-xs text-muted">
                        Typical fit: {guide.fit}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-rule px-6 py-4">
                    <Link
                      href={`/products/category/${slug}`}
                      className="text-sm font-medium text-ink hover:text-accent transition-colors duration-150"
                    >
                      Explore {category}
                    </Link>
                    <Link
                      href={`/contact?topic=${encodeURIComponent(category)}`}
                      className="text-sm font-medium text-accent hover:text-accent-hi transition-colors duration-150"
                    >
                      Enquire
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="surface-card p-10 text-center">
            <p className="text-lg font-medium text-ink mb-2">
              No systems match this category filter.
            </p>
            <p className="text-sm text-ink-2 mb-6">
              Reset the filter or contact Gautam Air Condition for custom sizing.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className="btn-primary"
            >
              Reset filter
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
