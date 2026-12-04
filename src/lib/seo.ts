import type { Metadata } from "next";
import {
  businessConfig,
  hasVerifiedAddress,
  hasVerifiedPhone,
} from "@/data/business";
import type { ProductItem } from "@/data/products";
import type { ServiceItem } from "@/data/services";
import type { VerifiedReview } from "@/data/testimonials";

interface MetadataInput {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  image?: string;
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  keywords = [],
  image = "/images/showroom/hero-og.jpg",
}: MetadataInput): Metadata {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  const canonicalPath = path.startsWith("/") ? path : `/${path}`;
  const fullUrl = baseUrl
    ? `${baseUrl}${canonicalPath === "/" ? "" : canonicalPath}`
    : undefined;

  const defaultKeywords = [
    "Gautam Aircondition",
    "AC showroom",
    "air conditioner showroom",
    "AC dealer",
    "air conditioning solutions",
    "AC product categories",
  ];

  if (businessConfig.contact.city) {
    defaultKeywords.push(
      `air conditioner shop in ${businessConfig.contact.city}`,
      `AC showroom in ${businessConfig.contact.city}`
    );
  }

  return {
    title,
    description,
    keywords: Array.from(new Set([...defaultKeywords, ...keywords])),
    ...(fullUrl ? { alternates: { canonical: fullUrl } } : {}),
    openGraph: {
      title,
      description,
      ...(fullUrl ? { url: fullUrl } : {}),
      siteName: businessConfig.name,
      type: "website",
      ...(baseUrl
        ? {
            images: [
              {
                url: `${baseUrl}${image}`,
                width: 1200,
                height: 630,
                alt: `${businessConfig.name} — ${title}`,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(baseUrl ? { images: [`${baseUrl}${image}`] } : {}),
    },
  };
}

export function buildOrganizationJsonLd() {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  const sameAs = Object.values(businessConfig.socialLinks).filter(
    (value): value is string => Boolean(value && value.startsWith("http"))
  );

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: businessConfig.name,
    ...(baseUrl
      ? { url: baseUrl, logo: `${baseUrl}${businessConfig.logoPath}` }
      : {}),
    description: businessConfig.description,
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(hasVerifiedPhone() ? { telephone: businessConfig.contact.phoneDisplay } : {}),
    ...(businessConfig.contact.email ? { email: businessConfig.contact.email } : {}),
  };
}

export function buildWebsiteJsonLd() {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: businessConfig.name,
    ...(baseUrl ? { url: baseUrl } : {}),
    description: businessConfig.description,
  };
}

export function buildLocalBusinessJsonLd(reviews: VerifiedReview[] = []) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HVACBusiness",
    name: businessConfig.name,
    ...(baseUrl ? { url: baseUrl } : {}),
    description: businessConfig.description,
  };

  if (hasVerifiedPhone()) {
    data.telephone = businessConfig.contact.phoneDisplay;
  }

  if (businessConfig.contact.email) {
    data.email = businessConfig.contact.email;
  }

  if (hasVerifiedAddress()) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: businessConfig.contact.streetAddress,
      addressLocality: businessConfig.contact.city,
      addressRegion: businessConfig.contact.state,
      postalCode: businessConfig.contact.postalCode,
      addressCountry: businessConfig.contact.country,
    };
  }

  if (businessConfig.googleMapsUrl) {
    data.hasMap = businessConfig.googleMapsUrl;
  }

  if (businessConfig.hours.length > 0) {
    data.openingHours = businessConfig.hours.map((entry) => `${entry.days} ${entry.hours}`);
  }

  if (reviews.length > 0) {
    const avg =
      reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: Number(avg.toFixed(1)),
      reviewCount: reviews.length,
    };
  }

  return data;
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      ...(baseUrl
        ? { item: `${baseUrl}${item.path === "/" ? "" : item.path}` }
        : {}),
    })),
  };
}

export function buildProductJsonLd(product: ProductItem) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.brand} ${product.modelName}`,
    description: product.tagline,
    category: product.category,
    ...(baseUrl ? { image: `${baseUrl}${product.image}` } : {}),
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    ...(baseUrl ? { url: `${baseUrl}/products/${product.slug}` } : {}),
  };
}

export function buildServiceJsonLd(service: ServiceItem) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.detailedDescription,
    serviceType: service.title,
    provider: {
      "@type": "HVACBusiness",
      name: businessConfig.name,
      ...(baseUrl ? { url: baseUrl } : {}),
    },
    ...(baseUrl ? { url: `${baseUrl}/services#${service.slug}` } : {}),
  };
}
