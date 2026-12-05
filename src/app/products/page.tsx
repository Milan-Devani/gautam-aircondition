import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductsSection from "@/components/sections/ProductsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import { productCategories } from "@/data/products";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "AC Categories — Split, Window, Inverter, Commercial, Cassette & Tower | Gautam Aircondition",
  description:
    "Browse Split AC, Window AC, Inverter AC, Commercial AC, Cassette AC, and Tower AC solutions at Gautam Aircondition.",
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
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />

      <div className="container-shell">
        <Breadcrumbs items={[{ label: "Products" }]} />
        <h1 className="sr-only">Gautam Aircondition Product Categories</h1>
      </div>

      <ProductsSection initialCategory={initialCategory} showAllLink={false} />
      <BrandsSection />
    </main>
  );
}
