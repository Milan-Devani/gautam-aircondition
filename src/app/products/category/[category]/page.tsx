import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductsSection from "@/components/sections/ProductsSection";
import {
  getCategorySlug,
  productCategories,
  type ProductCategory,
} from "@/data/products";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

function findCategoryBySlug(slug: string): ProductCategory | undefined {
  return productCategories.find(
    (category) => getCategorySlug(category) === slug
  );
}

export function generateStaticParams() {
  return productCategories.map((category) => ({
    category: getCategorySlug(category),
  }));
}

export function generateMetadata({
  params,
}: {
  params: { category: string };
}): Metadata {
  const category = findCategoryBySlug(params.category);
  if (!category) {
    return buildPageMetadata({
      title: "Category Not Found | Gautam Aircondition",
      description: "The requested air conditioner category could not be found.",
      path: `/products/category/${params.category}`,
    });
  }

  return buildPageMetadata({
    title: `${category} Category | Gautam Aircondition`,
    description: `Ask Gautam Aircondition to confirm current ${category} models, specifications, pricing, and availability.`,
    path: `/products/category/${params.category}`,
    keywords: [category, `buy ${category}`, `${category} dealer`],
  });
}

export default function ProductCategoryPage({
  params,
}: {
  params: { category: string };
}) {
  const category = findCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: category, path: `/products/category/${params.category}` },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Products", href: "/products" },
            { label: category },
          ]}
        />
        <h1 className="sr-only">{category} at Gautam Aircondition</h1>
      </div>

      <ProductsSection initialCategory={category} showAllLink={true} />
    </main>
  );
}
