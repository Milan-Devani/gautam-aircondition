import type { Metadata } from "next";
import { brands } from "@/data/brands";
import {
  businessConfig,
  hasVerifiedPhone,
  sizingFaqs,
} from "@/data/business";
import type { ProductItem } from "@/data/products";
import { services, type ServiceItem } from "@/data/services";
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
    "Gautam Air Condition",
    "Gautam Aircondition",
    "The Total Cooling Solution",
    "AC dealer Ankleshwar",
    "AC dealer Bharuch",
    "AC installation Ankleshwar",
    "AC installation Bharuch",
    "AC repair Ankleshwar",
    "AC repair Bharuch",
    "AC AMC Ankleshwar Bharuch",
    "VRV VRF system Gujarat",
    "Air Cooled Chiller Ankleshwar",
    "Ductable AC Bharuch",
    "Cassette AC Ankleshwar",
    "Split AC dealer Gujarat",
    "Daikin AC Ankleshwar",
    "O General AC Bharuch",
    "Mitsubishi Heavy Duty AC Gujarat",
  ];

  return {
    title,
    description,
    keywords: Array.from(new Set([...defaultKeywords, ...keywords])),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    ...(fullUrl ? { alternates: { canonical: fullUrl } } : {}),
    openGraph: {
      title,
      description,
      ...(fullUrl ? { url: fullUrl } : {}),
      siteName: businessConfig.name,
      locale: "en_IN",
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
    alternateName: ["Gautam Aircondition", "TEAM GAUTAM"],
    slogan: businessConfig.tagline,
    foundingDate: businessConfig.establishedYear,
    ...(baseUrl
      ? { url: baseUrl, logo: `${baseUrl}${businessConfig.logoPath}` }
      : {}),
    description: businessConfig.description,
    numberOfEmployees: {
      "@type": "QuantitativeValue",
      value: 30,
    },
    areaServed: businessConfig.serviceAreas,
    contactPoint: businessConfig.branches.flatMap((branch) => {
      const contactPoint = {
        "@type": "ContactPoint",
        name: branch.name,
        email: branch.email,
        areaServed: branch.city,
        availableLanguage: ["English", "Gujarati", "Hindi"],
      };
      return [
        { ...contactPoint, contactType: "sales", telephone: branch.phoneDisplay },
        { ...contactPoint, contactType: "customer service", telephone: branch.servicePhone.display },
      ];
    }),
    brand: brands
      .filter((b) => b.isActive)
      .map((brand) => ({
        "@type": "Brand",
        name: brand.name,
      })),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(hasVerifiedPhone()
      ? { telephone: businessConfig.contact.phoneDisplay }
      : {}),
    ...(businessConfig.contact.email
      ? { email: businessConfig.contact.email }
      : {}),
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
    inLanguage: "en-IN",
  };
}

export function buildLocalBusinessJsonLd(reviews: VerifiedReview[] = []) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");

  return businessConfig.branches.map((branch, idx) => {
    const data: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "HVACBusiness",
      "@id": baseUrl ? `${baseUrl}/#${branch.id}` : `#${branch.id}`,
      name: `${businessConfig.name} — ${branch.name}`,
      description: businessConfig.description,
      slogan: businessConfig.tagline,
      foundingDate: businessConfig.establishedYear,
      ...(baseUrl
        ? {
            url: baseUrl,
            image: `${baseUrl}/images/showroom/hero-og.jpg`,
            logo: `${baseUrl}${businessConfig.logoPath}`,
          }
        : {}),
      telephone: branch.phoneDisplay,
      email: branch.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: branch.streetAddress,
        addressLocality: branch.city,
        addressRegion: branch.state,
        postalCode: branch.postalCode,
        addressCountry: branch.country,
      },
      areaServed: businessConfig.serviceAreas,
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Air Conditioning Sales & Services",
        itemListElement: services.map((svc) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: svc.title,
            description: svc.shortDescription,
          },
        })),
      },
    };

    if (idx === 0 && businessConfig.googleMapsUrl) {
      data.hasMap = businessConfig.googleMapsUrl;
    }

    if (businessConfig.hours.length > 0) {
      data.openingHours = businessConfig.hours.map(
        (entry) => `${entry.days} ${entry.hours}`
      );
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
  });
}

export function buildFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: sizingFaqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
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
    name: product.modelName,
    description: product.tagline,
    category: product.category,
    ...(baseUrl ? { image: `${baseUrl}${product.image}` } : {}),
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "Cooling Capacity",
        value: product.coolingCapacityLabel,
      },
      ...product.specifications.map((spec) => ({
        "@type": "PropertyValue",
        name: spec.label,
        value: spec.value,
      })),
    ],
    ...(baseUrl ? { url: `${baseUrl}/products/${product.slug}` } : {}),
  };
}

export function buildProductListJsonLd(
  items: ProductItem[],
  listName: string,
  path: string
) {
  const baseUrl = businessConfig.siteUrl.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    ...(baseUrl ? { url: `${baseUrl}${path}` } : {}),
    numberOfItems: items.length,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.modelName,
      ...(baseUrl ? { url: `${baseUrl}/products/${item.slug}` } : {}),
    })),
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
    areaServed: businessConfig.serviceAreas,
    provider: {
      "@type": "HVACBusiness",
      name: businessConfig.name,
      ...(baseUrl ? { url: baseUrl } : {}),
    },
    ...(baseUrl ? { url: `${baseUrl}/services#${service.slug}` } : {}),
  };
}
