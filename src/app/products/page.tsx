import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductsSection from "@/components/sections/ProductsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import { productCategories } from "@/data/products";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "AC Product Categories | Gautam Aircondition",
  description:
    "Browse air-conditioning categories and contact Gautam Aircondition to confirm current models, specifications, pricing, and availability.",
  path: "/products",
});

export default function ProductsPage({
  searchParams,
}: {
  searchParams?: { category?: string };
}) {
  const requestedCategory = searchParams?.category || "all";
  const initialCategory = (productCategories as string[]).includes(requestedCategory)
    ? requestedCategory
    : "all";

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
  ];

  return (
    <main className="pt-28 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Products" }]} />
        <h1 className="sr-only">Gautam Aircondition Product Catalog</h1>
      </div>

      <ProductsSection initialCategory={initialCategory} showAllLink={false} />
      <BrandsSection />
    </main>
  );
}
