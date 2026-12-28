import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductsSection from "@/components/sections/ProductsSection";
import {
  getCategorySlug,
  productCategories,
  products,
  type ProductCategory,
} from "@/data/products";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductListJsonLd,
} from "@/lib/seo";

function findCategoryBySlug(slug: string): ProductCategory | undefined {
  return productCategories.find(
    (category) => getCategorySlug(category) === slug
  );
}

export const dynamicParams = false;

export function generateStaticParams() {
  return productCategories.map((category) => ({
    category: getCategorySlug(category),
  }));
}

export async function generateMetadata({
  params: routeParams,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const params = await routeParams;
  const category = findCategoryBySlug(params.category);
  if (!category) {
    return buildPageMetadata({
      title: "Category Not Found | Gautam Air Condition",
      description: "The requested air conditioner category could not be found.",
      path: `/products/category/${params.category}`,
    });
  }

  return buildPageMetadata({
    title: `${category} in Ankleshwar & Bharuch | Gautam Air Condition`,
    description: `Explore ${category} sales, installation, repairing, and AMC solutions by Gautam Air Condition across Ankleshwar, Bharuch, and Gujarat.`,
    path: `/products/category/${params.category}`,
    keywords: [
      category,
      `${category} Ankleshwar`,
      `${category} Bharuch`,
      `${category} dealer Gujarat`,
    ],
  });
}

export default async function ProductCategoryPage({
  params: routeParams,
}: {
  params: Promise<{ category: string }>;
}) {
  const params = await routeParams;
  const category = findCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const categoryProducts = products.filter(
    (item) => item.category === category
  );

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: category, path: `/products/category/${params.category}` },
  ];

  return (
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={buildProductListJsonLd(
          categoryProducts,
          `${category} — Gautam Air Condition`,
          `/products/category/${params.category}`
        )}
      />

      <div className="container-shell route-mast">
        <Breadcrumbs
          items={[
            { label: "Products", href: "/products" },
            { label: category },
          ]}
        />
        <h1 className="route-title">{category}</h1>
        <p className="route-intro">Explore available systems and ask our team about sizing, installation, and pricing.</p>
      </div>

      <ProductsSection initialCategory={category} showIntro={false} useCatalogImages />
    </main>
  );
}
