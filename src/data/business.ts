export interface BusinessHoursEntry {
  days: string;
  hours: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  youtube?: string;
}

export interface BusinessConfig {
  name: string;
  legalName: string;
  tagline: string;
  description: string;
  siteUrl: string;
  logoPath: string;
  contact: {
    streetAddress: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phoneDisplay: string;
    phoneHref: string;
    whatsappNumber: string; // Digits only with country code, e.g. "91XXXXXXXXXX"
    email: string;
  };
  hours: BusinessHoursEntry[];
  googleMapsUrl: string;
  googleBusinessProfileUrl: string;
  googleReviewUrl: string;
  socialLinks: SocialLinks;
  analytics: {
    gaMeasurementId: string;
    gtmId: string;
    googleSiteVerification: string;
  };
}

/**
 * Centralized Business Content Configuration
 * Replace empty strings with verified showroom details (or set via environment variables)
 * before publishing to production. Unconfigured fields gracefully fall back to safe
 * placeholder UI states and are omitted from structured data.
 */
export const businessConfig: BusinessConfig = {
  name: "Gautam Aircondition",
  legalName: "Gautam Aircondition",
  tagline: "Experience the Perfect Climate.",
  description:
    "Air conditioning showroom and cooling solutions provider. Contact Gautam Aircondition to confirm available products, services, and business details.",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : ""),
  logoPath: "/images/logo/gautam-logo.svg",
  contact: {
    streetAddress: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "",
    city: process.env.NEXT_PUBLIC_BUSINESS_CITY || "",
    state: process.env.NEXT_PUBLIC_BUSINESS_STATE || "",
    postalCode: process.env.NEXT_PUBLIC_BUSINESS_POSTAL || "",
    country: "IN",
    phoneDisplay: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "",
    phoneHref: process.env.NEXT_PUBLIC_BUSINESS_PHONE
      ? `tel:${process.env.NEXT_PUBLIC_BUSINESS_PHONE.replace(/[^+\d]/g, "")}`
      : "",
    whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
    email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "",
  },
  hours: [
    // Add verified operating hours when ready, e.g.:
    // { days: "Monday - Saturday", hours: "10:00 AM - 8:00 PM" },
  ],
  googleMapsUrl: process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL || "",
  googleBusinessProfileUrl: process.env.NEXT_PUBLIC_GBP_URL || "",
  googleReviewUrl: process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL || "",
  socialLinks: {
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || "",
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || "",
    twitter: process.env.NEXT_PUBLIC_SOCIAL_TWITTER || "",
    linkedin: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN || "",
  },
  analytics: {
    gaMeasurementId: process.env.NEXT_PUBLIC_GA_ID || "",
    gtmId: process.env.NEXT_PUBLIC_GTM_ID || "",
    googleSiteVerification: process.env.NEXT_PUBLIC_GSC_VERIFICATION || "",
  },
};

export function hasVerifiedAddress(): boolean {
  return Boolean(businessConfig.contact.streetAddress && businessConfig.contact.city);
}

export function hasVerifiedPhone(): boolean {
  return Boolean(businessConfig.contact.phoneDisplay && businessConfig.contact.phoneHref);
}

export function hasVerifiedWhatsApp(): boolean {
  return businessConfig.contact.whatsappNumber.length >= 10;
}

export function buildWhatsAppUrl(message?: string): string | null {
  if (!hasVerifiedWhatsApp()) return null;
  const text =
    message ||
    "Hello Gautam Aircondition, I am interested in your AC products. Please share more details.";
  return `https://wa.me/${businessConfig.contact.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export const whyChooseUsBenefits = [
  {
    id: "quality-products",
    title: "Product Information",
    description:
      "Ask about current models, verified specifications, and product availability.",
    iconName: "ShieldCheck",
  },
  {
    id: "trusted-brands",
    title: "Brand Availability",
    description:
      "Confirm which manufacturers and models are currently available from the showroom.",
    iconName: "Award",
  },
  {
    id: "expert-guidance",
    title: "Cooling Options",
    description:
      "Share your space and usage requirements when asking about a suitable AC category.",
    iconName: "Compass",
  },
  {
    id: "competitive-pricing",
    title: "Current Pricing",
    description:
      "Request a current quote for the model and options you are considering.",
    iconName: "BadgeIndianRupee",
  },
  {
    id: "professional-service",
    title: "Service Availability",
    description:
      "Ask which installation or maintenance services are currently offered.",
    iconName: "Wrench",
  },
  {
    id: "customer-support",
    title: "Enquiries",
    description:
      "Contact the showroom with questions about products, availability, or business details.",
    iconName: "Headphones",
  },
  {
    id: "complete-solutions",
    title: "Residential & Commercial",
    description:
      "Ask about cooling product categories for a home, workplace, or other space.",
    iconName: "Snowflake",
  },
] as const;
