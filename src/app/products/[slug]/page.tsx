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
import { getProductBySlug, products } from "@/data/products";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
} from "@/lib/seo";

export function generateStaticParams() {
  return products.map((product) => ({
    slug: product.slug,
  }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const product = getProductBySlug(params.slug);
  if (!product) {
    return buildPageMetadata({
      title: "Product Not Found | Gautam Aircondition",
      description: "The requested AC product could not be found.",
      path: `/products/${params.slug}`,
    });
  }

  return buildPageMetadata({
    title: `${product.brand} ${product.modelName} (${product.category}) | Gautam Aircondition`,
    description: `${product.tagline} Explore ${product.category} solutions and request showroom pricing at Gautam Aircondition.`,
    path: `/products/${product.slug}`,
    image: product.image,
  });
}

export default function ProductDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = getProductBySlug(params.slug);
  if (!product) {
    notFound();
  }

  const whatsappHref = buildWhatsAppUrl(
    `Hello Gautam Aircondition, I am interested in ${product.brand} ${product.modelName} (${product.category}). Please share showroom price, availability, and specifications.`
  );

  const relatedProducts = products
    .filter((item) => item.id !== product.id)
    .slice(0, 3);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: `${product.brand} ${product.modelName}`, path: `/products/${product.slug}` },
  ];

  return (
    <main className="pt-28 pb-24 bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildProductJsonLd(product)} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: "Products", href: "/products" },
            { label: `${product.brand} ${product.modelName}` },
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Product Visual */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-soft-silver bg-gradient-to-br from-ice-blue/70 via-white to-soft-silver/70 shadow-glass">
              <Image
                src={product.image}
                alt={`${product.brand} ${product.modelName} - ${product.category}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <span className="absolute top-4 left-4 rounded-full bg-deep-navy/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                {product.category}
              </span>
            </div>
          </div>

          {/* Product Details */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-electric-blue mb-2">
                {product.brand}
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-deep-navy sm:text-4xl lg:text-5xl">
                {product.modelName}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
                {product.tagline}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-3xl border border-soft-silver bg-ice-blue/25 p-5">
              <div className="flex items-start gap-3">
                <Snowflake className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Cooling Capacity
                  </p>
                  <p className="text-sm font-bold text-deep-navy mt-0.5">
                    {product.coolingCapacityLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Zap className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Technology
                  </p>
                  <p className="text-sm font-bold text-deep-navy mt-0.5">
                    {product.inverterInfo}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2">
                <ShieldCheck className="h-5 w-5 text-electric-blue shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Energy Rating &amp; Pricing
                  </p>
                  <p className="text-sm font-bold text-deep-navy mt-0.5">
                    {product.energyRatingLabel} — {product.priceDisplay}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Highlights */}
            <div>
              <h2 className="text-lg font-bold text-deep-navy mb-3">
                Key Highlights
              </h2>
              <ul className="space-y-2.5">
                {product.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="h-4 w-4 text-electric-blue shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Specification Summary Table */}
            <div className="rounded-2xl border border-soft-silver overflow-hidden">
              <div className="bg-soft-silver/45 px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-deep-navy">
                Overview Specifications
              </div>
              <dl className="divide-y divide-soft-silver">
                {product.specifications.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 px-5 py-3 text-sm"
                  >
                    <dt className="font-semibold text-slate-600">{spec.label}</dt>
                    <dd className="sm:col-span-2 text-deep-navy font-medium">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap gap-3.5 pt-2">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Enquiry</span>
                </a>
              )}

              <Link
                href={`/contact?topic=${encodeURIComponent(`${product.brand} ${product.modelName}`)}`}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-deep-navy px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#0d2d57] transition-colors"
              >
                <span>Request Showroom Quote</span>
              </Link>

              {hasVerifiedPhone() && (
                <a
                  href={businessConfig.contact.phoneHref}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-deep-navy/20 bg-white px-6 py-3.5 text-sm font-semibold text-deep-navy hover:bg-ice-blue/40 transition-colors"
                >
                  <Phone className="h-4 w-4 text-electric-blue" />
                  <span>{businessConfig.contact.phoneDisplay}</span>
                </a>
              )}
            </div>

            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-deep-navy transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to all AC categories</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section className="mt-24 pt-16 border-t border-soft-silver">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-deep-navy mb-8">
            Explore Other Cooling Solutions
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
