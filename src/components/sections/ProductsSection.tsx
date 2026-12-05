"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/ui/ProductCard";
import ActionButton from "@/components/ui/ActionButton";
import {
  getCategorySlug,
  productCategories,
  products,
  type ProductCategory,
} from "@/data/products";
import { useGsapContext } from "@/hooks/useGsapContext";
import { cn } from "@/lib/utils";

interface ProductsSectionProps {
  initialCategory?: string;
  showAllLink?: boolean;
}

const categoryCatalogGuide: Record<
  ProductCategory,
  { summary: string; fit: string; image: string }
> = {
  "Split AC": {
    summary: "Wall-mounted indoor unit paired with an outdoor condenser for quiet cooling.",
    fit: "Bedrooms, living rooms, home studios",
    image: "/images/ac/split-ac.jpg",
  },
  "Inverter AC": {
    summary: "Variable-speed compressor modulation designed for steady indoor temperatures.",
    fit: "Daily extended cooling across residential rooms",
    image: "/images/ac/inverter-ac.jpg",
  },
  "Window AC": {
    summary: "Self-contained single-chassis unit suited to standard window openings.",
    fit: "Compact bedrooms, cabins, study rooms",
    image: "/images/ac/window-ac.jpg",
  },
  "Commercial AC": {
    summary: "High-capacity climate systems planned around floor area and occupancy.",
    fit: "Offices, clinics, showrooms, retail floors",
    image: "/images/ac/commercial-ac.jpg",
  },
  "Cassette AC": {
    summary: "Flush ceiling-mounted four-way discharge preserving usable wall space.",
    fit: "Conference rooms, hospitality, false ceilings",
    image: "/images/ac/cassette-ac.jpg",
  },
  "Tower AC": {
    summary: "Freestanding vertical unit delivering long-throw cooling without wall mounting.",
    fit: "Halls, glass-facade lobbies, large rooms",
    image: "/images/ac/tower-ac.jpg",
  },
};

export default function ProductsSection({
  initialCategory = "all",
  showAllLink = true,
}: ProductsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState<string>("all");

  const availableBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))),
    []
  );

  const visibleCategories = useMemo(() => {
    if (selectedCategory === "all") return productCategories;
    return productCategories.filter((cat) => cat === selectedCategory);
  }, [selectedCategory]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.category === selectedCategory;
      const matchesBrand =
        selectedBrand === "all" || product.brand === selectedBrand;
      return matchesCategory && matchesBrand;
    });
  }, [selectedCategory, selectedBrand]);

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
    { scope: sectionRef, dependencies: [selectedCategory, selectedBrand] }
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
            title="Cooling categories for every room."
            description="Compare system types below, then contact the showroom to confirm current models, star ratings, and pricing."
          />

          {showAllLink && (
            <ActionButton href="/products" variant="secondary" className="self-start">
              <span>Full catalog page</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </ActionButton>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={selectedCategory === "all" && selectedBrand === "all"}
            onClick={() => {
              setSelectedCategory("all");
              setSelectedBrand("all");
            }}
            className={cn(
              "rounded-control px-4 py-2 text-sm font-medium transition-colors duration-150",
              selectedCategory === "all" && selectedBrand === "all"
                ? "bg-ink text-plate"
                : "border border-rule bg-plate text-ink-2 hover:text-ink"
            )}
          >
            All categories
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

        {/* Brand Filters when stocked products exist */}
        {availableBrands.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-muted mr-1">Brand</span>
            <button
              type="button"
              aria-pressed={selectedBrand === "all"}
              onClick={() => setSelectedBrand("all")}
              className={cn(
                "rounded-control px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                selectedBrand === "all"
                  ? "bg-ink text-plate"
                  : "border border-rule bg-plate text-ink-2 hover:text-ink"
              )}
            >
              All brands
            </button>
            {availableBrands.map((brand) => (
              <button
                key={brand}
                type="button"
                aria-pressed={selectedBrand === brand}
                onClick={() => setSelectedBrand(brand)}
                className={cn(
                  "rounded-control px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                  selectedBrand === brand
                    ? "bg-ink text-plate"
                    : "border border-rule bg-plate text-ink-2 hover:text-ink"
                )}
              >
                {brand}
              </button>
            ))}
          </div>
        )}

        {/* Render verified ProductCards when stocked, otherwise show architectural category guide */}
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
                        alt={`${category} studio overview`}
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
              No models match this category and brand filter.
            </p>
            <p className="text-sm text-ink-2 mb-6">
              Reset the filters or message the showroom for current stock options.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedBrand("all");
              }}
              className="btn-primary"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
