import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Phone,
  ShieldCheck,
  Snowflake,
  Zap,
} from "lucide-react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import JsonLd from "@/components/ui/JsonLd";
import ProductCard from "@/components/ui/ProductCard";
import { buildWhatsAppUrl, businessConfig, hasVerifiedPhone } from "@/data/business";
import { getCategorySlug, getProductBySlug, products } from "@/data/products";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
} from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((product) => ({
    slug: product.slug,
  }));
}

export async function generateMetadata({
  params: routeParams,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const params = await routeParams;
  const product = getProductBySlug(params.slug);
  if (!product) {
    return buildPageMetadata({
      title: "Product Not Found | Gautam Air Condition",
      description: "The requested AC product could not be found.",
      path: `/products/${params.slug}`,
    });
  }

  return buildPageMetadata({
    title: `${product.modelName} (${product.coolingCapacityLabel}) — Ankleshwar & Bharuch | ${businessConfig.name}`,
    description: `${product.tagline} Supplied and installed by ${businessConfig.name} across Ankleshwar, Bharuch, and Gujarat.`,
    path: `/products/${product.slug}`,
    image: product.image,
    keywords: [
      product.modelName,
      product.category,
      `${product.modelName} Ankleshwar`,
      `${product.modelName} Bharuch`,
      product.coolingCapacityLabel,
    ],
  });
}

export default async function ProductDetailPage({
  params: routeParams,
}: {
  params: Promise<{ slug: string }>;
}) {
  const params = await routeParams;
  const product = getProductBySlug(params.slug);
  if (!product) {
    notFound();
  }

  const whatsappHref = buildWhatsAppUrl(
    `Hello ${businessConfig.name}, I am interested in ${product.modelName} (${product.category} — ${product.coolingCapacityLabel}). Please share quotation, brand options, and installation details.`
  );

  const relatedProducts = products
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    {
      name: product.category,
      path: `/products/category/${getCategorySlug(product.category)}`,
    },
    { name: product.modelName, path: `/products/${product.slug}` },
  ];

  return (
    <main className="pt-28 pb-24 bg-paper">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildProductJsonLd(product)} />

      <div className="container-shell">
        <Breadcrumbs
          items={[
            { label: "Products", href: "/products" },
            {
              label: product.category,
              href: `/products/category/${getCategorySlug(product.category)}`,
            },
            { label: product.modelName },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Product Visual */}
          <div data-reveal className="lg:col-span-6">
            <div className="surface-card relative aspect-[4/3] w-full overflow-hidden rounded-panel">
              <Image
                data-skeleton-image="loading"
                src={product.image}
                alt={`${product.modelName} — ${product.category} by ${businessConfig.name}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                quality={95}
                className="object-contain p-6 sm:p-8"
              />
              <span className="absolute top-4 left-4 rounded-md bg-ink px-3 py-1 text-xs font-medium text-plate">
                {product.category}
              </span>
            </div>
          </div>

          {/* Product Details */}
          <div data-reveal className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-sm font-medium text-accent mb-2">
                {product.brand}
              </p>
              <h1 className="section-title">
                {product.modelName}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-ink-2 leading-relaxed">
                {product.tagline}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 rounded-panel border border-rule bg-paper-2 p-5 sm:p-7">
              <div className="flex items-start gap-3">
                <Snowflake
                  className="h-5 w-5 text-accent shrink-0 mt-0.5"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-xs font-medium text-muted">
                    Cooling capacity
                  </p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {product.coolingCapacityLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Zap
                  className="h-5 w-5 text-accent shrink-0 mt-0.5"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-xs font-medium text-muted">
                    Key feature
                  </p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {product.inverterInfo}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <ShieldCheck
                  className="h-5 w-5 text-accent shrink-0 mt-0.5"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-xs font-medium text-muted">
                    Availability &amp; quotation
                  </p>
                  <p className="text-sm font-semibold text-ink mt-0.5">
                    {product.energyRatingLabel} · {product.priceDisplay}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Highlights */}
            <div>
              <h2 className="font-display text-lg font-medium text-ink mb-3">
                Key highlights
              </h2>
              <ul className="space-y-2.5">
                {product.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-ink-2"
                  >
                    <CheckCircle2
                      className="h-4 w-4 text-accent shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Specification Summary Table */}
            <div className="surface-card overflow-hidden">
              <div className="bg-paper-2 border-b border-rule px-5 py-3 text-sm font-medium text-ink">
                Specifications &amp; capacities
              </div>
              <dl className="divide-y divide-rule">
                {product.specifications.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3 text-sm"
                  >
                    <dt className="font-medium text-muted">{spec.label}</dt>
                    <dd className="sm:col-span-2 text-ink font-medium">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                href={`/contact?topic=${encodeURIComponent(product.modelName)}`}
                className="btn-primary"
              >
                <span>Request project quote</span>
              </Link>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <MessageCircle className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  <span>WhatsApp enquiry</span>
                </a>
              )}

              {hasVerifiedPhone() && (
                <a
                  href={businessConfig.contact.phoneHref}
                  className="btn-secondary"
                >
                  <Phone className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  <span>{businessConfig.contact.phoneDisplay}</span>
                </a>
              )}
            </div>

            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink transition-colors"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                <span>Back to all AC systems</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section data-reveal className="mt-20 pt-14 border-t border-rule">
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink mb-8">
            Explore other cooling solutions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
