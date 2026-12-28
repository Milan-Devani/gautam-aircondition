import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductsSection from "@/components/sections/ProductsSection";
import BrandsSection from "@/components/sections/BrandsSection";
import { productCategories, products } from "@/data/products";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductListJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title:
    "AC Systems — Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Package, VRV/VRF & Chillers | Gautam Air Condition",
  description:
    "Browse Split AC (1.0–3.0 TR), 1-Way & 4-Way Cassette AC, Ceiling Concealed & Ductable AC (up to 22 TR), Floor Mounted Package AC, VRV / VRF Systems, and Air Cooled Chillers at Gautam Air Condition in Ankleshwar & Bharuch.",
  path: "/products",
});

export default function ProductsPage({
  searchParams,
}: {
  searchParams?: { category?: string };
}) {
  const requestedCategory = process.env.NEXT_PUBLIC_STATIC_SITE === "1"
    ? "all" : searchParams?.category || "all";
  const initialCategory = (productCategories as string[]).includes(
    requestedCategory
  )
    ? requestedCategory
    : "all";

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
  ];

  return (
    <main className="pt-28 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={buildProductListJsonLd(
          products,
          "Air Conditioning Systems Catalog — Gautam Air Condition",
          "/products"
        )}
      />

      <div className="container-shell route-mast">
        <Breadcrumbs items={[{ label: "Products" }]} />
        <h1 className="route-title">Air conditioning systems</h1>
        <p className="route-intro">Browse systems for homes and commercial spaces, from wall-mounted units to central cooling.</p>
      </div>

      <ProductsSection initialCategory={initialCategory} showAllLink={false} showIntro={false} useCatalogImages />
      <BrandsSection />
    </main>
  );
}
