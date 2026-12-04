"use client";

import { useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { SlidersHorizontal, ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/ui/ProductCard";
import ActionButton from "@/components/ui/ActionButton";
import { productCategories, products } from "@/data/products";
import { useGsapContext } from "@/hooks/useGsapContext";
import { cn } from "@/lib/utils";

interface ProductsSectionProps {
  initialCategory?: string;
  showAllLink?: boolean;
}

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
        y: 18,
        stagger: 0.04,
        duration: 0.24,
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
      className="relative py-24 lg:py-32 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Showroom Collection"
          title="Find Your Perfect Cooling Companion."
          description="Browse AC categories and ask the showroom to confirm current models, brands, specifications, and pricing."
          className="mb-12"
        />

        {/* Category Filters */}
        <div className="mb-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            aria-pressed={selectedCategory === "all" && selectedBrand === "all"}
            onClick={() => {
              setSelectedCategory("all");
              setSelectedBrand("all");
            }}
            className={cn(
              "button-feedback rounded-full px-5 py-2 text-sm font-medium",
              selectedCategory === "all" && selectedBrand === "all"
                ? "bg-deep-navy text-white shadow-sm"
                : "bg-soft-silver/75 text-deep-navy hover:bg-ice-blue"
            )}
          >
            All Categories
          </button>
          {productCategories.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "button-feedback rounded-full px-5 py-2 text-sm font-medium",
                selectedCategory === category
                  ? "bg-electric-blue text-deep-navy font-semibold shadow-sm"
                  : "bg-soft-silver/75 text-deep-navy hover:bg-ice-blue"
              )}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Brand Filters (Desktop & Mobile) */}
        {availableBrands.length > 0 && <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mr-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-electric-blue" />
            Brand:
          </span>
          <button
            type="button"
            aria-pressed={selectedBrand === "all"}
            onClick={() => setSelectedBrand("all")}
            className={cn(
              "button-feedback rounded-full px-3.5 py-1.5 text-xs font-semibold",
              selectedBrand === "all"
                ? "bg-deep-navy text-white"
                : "border border-soft-silver text-slate-600 hover:border-electric-blue hover:text-deep-navy"
            )}
          >
            All Brands
          </button>
          {availableBrands.map((brand) => (
            <button
              key={brand}
              type="button"
              aria-pressed={selectedBrand === brand}
              onClick={() => setSelectedBrand(brand)}
              className={cn(
                "button-feedback rounded-full px-3.5 py-1.5 text-xs font-semibold",
                selectedBrand === brand
                  ? "bg-deep-navy text-white"
                  : "border border-soft-silver text-slate-600 hover:border-electric-blue hover:text-deep-navy"
              )}
            >
              {brand}
            </button>
          ))}
        </div>}

        {/* Product Grid */}
        {products.length === 0 ? (
          <div className="rounded-3xl border border-soft-silver bg-ice-blue/25 p-10 sm:p-12 text-center">
            <p className="text-lg font-semibold text-deep-navy mb-2">
              Current product listings are being confirmed.
            </p>
            <p className="mx-auto max-w-2xl text-sm text-slate-600 mb-6">
              Ask Gautam Aircondition about current availability, exact model specifications, and pricing for the category you are interested in.
            </p>
            <ActionButton href="/contact?topic=Product%20Availability" variant="dark">
              <span>Ask About Availability</span>
              <ArrowRight className="h-4 w-4" />
            </ActionButton>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-soft-silver bg-ice-blue/25 p-12 text-center">
            <p className="text-lg font-semibold text-deep-navy mb-2">
              No units match this category and brand combination.
            </p>
            <p className="text-sm text-slate-600 mb-6">
              We can source additional configurations directly at the showroom. Reset filters or ask our team.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedBrand("all");
              }}
              className="button-feedback rounded-full bg-deep-navy px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0d2d57]"
            >
              Reset Filters
            </button>
          </div>
        )}

        {showAllLink && (
          <div className="mt-12 text-center">
            <ActionButton href="/products" variant="outline">
              <span>View Dedicated Products Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </ActionButton>
          </div>
        )}
      </div>
    </section>
  );
}
