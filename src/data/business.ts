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

export interface BranchInfo {
  id: string;
  name: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phoneDisplay: string;
  phoneHref: string;
  servicePhone: { display: string; href: string };
  whatsappNumber: string;
  email: string;
  latitude?: number;
  longitude?: number;
}

export interface CompanyStat {
  value: string;
  label: string;
  aboutLabel: string;
  detail: string;
}

export interface SectorItem {
  id: string;
  title: string;
  description: string;
}

export interface ClientItem {
  name: string;
  sector: string;
  logoPath?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface BusinessConfig {
  name: string;
  legalName: string;
  tagline: string;
  establishedYear: string;
  description: string;
  aboutSummary: string[];
  vision: string;
  mission: string;
  siteUrl: string;
  logoPath: string;
  serviceAreas: string[];
  stats: CompanyStat[];
  sectors: SectorItem[];
  branches: BranchInfo[];
  clients: {
    headline: string;
    description: string;
    industries: string[];
    items: ClientItem[];
  };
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

const ankleshwarPhone =
  process.env.NEXT_PUBLIC_BUSINESS_PHONE || "+91 97248 24317";

function optionalCoordinate(value: string | undefined): number | undefined {
  if (!value?.trim()) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export const businessConfig: BusinessConfig = {
  name: "Gautam Air Condition",
  legalName: "Gautam Air Condition",
  tagline: "The Total Cooling Solution",
  establishedYear: "2018",
  description:
    "Gautam Air Condition is a complete air conditioning solutions company established in 2018, serving Ankleshwar, Bharuch and the Gujarat industrial belt with AC Sales, Installation, Repairing, and AMC.",
  aboutSummary: [
    "Gautam Air Condition is a complete air conditioning solutions company, established in 2018 and serving customers across Ankleshwar, Bharuch and the wider Gujarat industrial belt. Under our tagline, The Total Cooling Solution, we take care of everything a customer needs: supply of leading-brand equipment, professional installation, timely repair and long-term maintenance.",
    "From a single split AC in a home to large VRV / VRF systems, AHU units and duct systems for factories, offices and commercial establishments, our trained technician team delivers dependable work with strong after-sales support.",
  ],
  vision:
    "TEAM GAUTAM has a vision of leadership in each of our businesses. Technology, customer satisfaction and sustainability are our guiding principles. We aim to come first in the customer's mind as the most trusted air conditioning solution provider.",
  mission:
    "To establish the GAUTAM brand as a brand of trust and confidence that customers believe in. To provide best-in-class products, solutions and services with consistency, and to keep improving the knowledge of our people.",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.gautamaircondition.in",
  logoPath: "/images/brand/gautam-official.png",
  serviceAreas: [
    "Ankleshwar",
    "Bharuch",
    "Gujarat Industrial Belt",
    "Gujarat",
  ],
  stats: [
    {
      value: "2018",
      label: "Established",
      aboutLabel: "Established",
      detail: "Serving Ankleshwar, Bharuch & Gujarat",
    },
    {
      value: "30",
      label: "Technicians",
      aboutLabel: "Technician Team",
      detail: "Trained installation & service team",
    },
    {
      value: "4000+",
      label: "Clients",
      aboutLabel: "Client Base",
      detail: "Happy residential & industrial clients",
    },
    {
      value: "156+",
      label: "Projects",
      aboutLabel: "Projects Done",
      detail: "VRV/VRF, AHU & ducted completions",
    },
  ],
  sectors: [
    {
      id: "commercial",
      title: "Commercial",
      description: "Offices, showrooms, restaurants and retail spaces",
    },
    {
      id: "industrial",
      title: "Industrial",
      description: "Plants, factories, laboratories and process areas",
    },
    {
      id: "residential",
      title: "Residential",
      description: "Homes, apartments and villas",
    },
    {
      id: "duct-system",
      title: "Duct System",
      description: "Centralised ducted cooling for large spaces",
    },
  ],
  branches: [
    {
      id: "ankleshwar",
      name: "Ankleshwar Branch",
      streetAddress: "G-15, Crystal Plaza, Opp. Sanatan School, Valiya Road",
      city: "Ankleshwar",
      state: "Gujarat",
      postalCode: "393001",
      country: "IN",
      phoneDisplay: "+91 97248 24317",
      phoneHref: "tel:+919724824317",
      servicePhone: { display: "+91 81413 61616", href: "tel:+918141361616" },
      whatsappNumber: "919724824317",
      email: "gautamac.ank@gmail.com",
      // Verified pin: https://share.google/Ko9yYlRLrJpJN81FX
      latitude: optionalCoordinate(process.env.NEXT_PUBLIC_ANKLESHWAR_LATITUDE) ?? 21.5990434,
      longitude: optionalCoordinate(process.env.NEXT_PUBLIC_ANKLESHWAR_LONGITUDE) ?? 73.0217546,
    },
    {
      id: "bharuch",
      name: "Bharuch Branch",
      streetAddress: "05, Bhagvati Enclave, Opp. D-Mart, Near ABC Circle",
      city: "Bharuch",
      state: "Gujarat",
      postalCode: "392002",
      country: "IN",
      phoneDisplay: "+91 81413 61515",
      phoneHref: "tel:+918141361515",
      servicePhone: { display: "+91 80000 01207", href: "tel:+918000001207" },
      whatsappNumber: "918141361616",
      email: "gautamac.bh@gmail.com",
      // Verified pin: https://share.google/YHNWausTncAXQRF8O
      latitude: optionalCoordinate(process.env.NEXT_PUBLIC_BHARUCH_LATITUDE) ?? 21.7227943,
      longitude: optionalCoordinate(process.env.NEXT_PUBLIC_BHARUCH_LONGITUDE) ?? 73.0057402,
    },
  ],
  clients: {
    headline: "Our Satisfied Clients",
    description:
      "Trusted by leading companies across chemicals, pharma, agro, manufacturing, infrastructure, banking and hospitality.",
    industries: [
      "Chemicals",
      "Pharma",
      "Agro",
      "Manufacturing",
      "Infrastructure",
      "Banking",
      "Hospitality",
    ],
    items: [
      {
        name: "MRF",
        sector: "Manufacturing",
        logoPath: "/images/clients/mrf.webp",
      },
      {
        name: "L&T (Larsen & Toubro)",
        sector: "Infrastructure",
        logoPath: "/images/clients/larsen-toubro.webp",
      },
      {
        name: "Godrej",
        sector: "Manufacturing",
        logoPath: "/images/clients/godrej.webp",
      },
      {
        name: "SRF",
        sector: "Chemicals",
        logoPath: "/images/clients/srf.webp",
      },
      {
        name: "Yokohama ATG",
        sector: "Manufacturing",
        logoPath: "/images/clients/yokohama-atg.webp",
      },
      {
        name: "Aarti Industries",
        sector: "Chemicals",
        logoPath: "/images/clients/aarti-industries.webp",
      },
      {
        name: "Rallis India Limited (A TATA Enterprise)",
        sector: "Agro",
        logoPath: "/images/clients/rallis-india.webp",
      },
      {
        name: "Alkyl Amines Chemicals Limited",
        sector: "Chemicals",
        logoPath: "/images/clients/alkyl-amines.webp",
      },
      {
        name: "Hikal",
        sector: "Pharma & Chemicals",
        logoPath: "/images/clients/hikal.webp",
      },
      {
        name: "Deepak Chem Tech",
        sector: "Chemicals",
        logoPath: "/images/clients/deepak-chem-tech.webp",
      },
      {
        name: "Gharda Chemicals",
        sector: "Chemicals & Agro",
        logoPath: "/images/clients/gharda-chemicals.webp",
      },
      {
        name: "BCC (Bharat Crop Care)",
        sector: "Agro",
        logoPath: "/images/clients/bharat-crop-care.webp",
      },
      {
        name: "Arrow Greentech Ltd.",
        sector: "Manufacturing",
        logoPath: "/images/clients/arrow-greentech.webp",
      },
      {
        name: "Unitop Group",
        sector: "Chemicals",
        logoPath: "/images/clients/unitop-group.webp",
      },
      {
        name: "Krishi India Corporation Limited",
        sector: "Agro",
        logoPath: "/images/clients/krishi-india.webp",
      },
      {
        name: "Bectochem Lödige",
        sector: "Process Technology",
        logoPath: "/images/clients/bectochem-lodige.webp",
      },
      {
        name: "Fosroc",
        sector: "Infrastructure",
        logoPath: "/images/clients/fosroc.webp",
      },
      {
        name: "Cohance Lifesciences",
        sector: "Pharma",
        logoPath: "/images/clients/cohance-lifesciences.webp",
      },
      {
        name: "Acutaas",
        sector: "Chemicals",
        logoPath: "/images/clients/acutaas.webp",
      },
      {
        name: "Kalupur Bank",
        sector: "Banking",
        logoPath: "/images/clients/kalupur-bank.webp",
      },
      {
        name: "William John's Pizza",
        sector: "Hospitality",
        logoPath: "/images/clients/william-johns-pizza.webp",
      },
      {
        name: "SBI (State Bank of India)",
        sector: "Banking",
        logoPath: "/images/clients/sbi.webp",
      },
      {
        name: "Avantor",
        sector: "Pharma & Life Sciences",
        logoPath: "/images/clients/avantor.webp",
      },
    ],
  },
  contact: {
    streetAddress:
      process.env.NEXT_PUBLIC_BUSINESS_ADDRESS ||
      "G-15, Crystal Plaza, Opp. Sanatan School, Valiya Road",
    city: process.env.NEXT_PUBLIC_BUSINESS_CITY || "Ankleshwar",
    state: process.env.NEXT_PUBLIC_BUSINESS_STATE || "Gujarat",
    postalCode: process.env.NEXT_PUBLIC_BUSINESS_POSTAL || "393001",
    country: "IN",
    phoneDisplay: ankleshwarPhone,
    phoneHref: `tel:${ankleshwarPhone.replace(/[^+\d]/g, "")}`,
    whatsappNumber: (
      process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919724824317"
    ).replace(/\D/g, ""),
    email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "gautamac.ank@gmail.com",
  },
  hours: [],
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
  return Boolean(
    businessConfig.contact.streetAddress && businessConfig.contact.city
  );
}

export function hasVerifiedPhone(): boolean {
  return Boolean(
    businessConfig.contact.phoneDisplay && businessConfig.contact.phoneHref
  );
}

export function hasVerifiedWhatsApp(): boolean {
  return businessConfig.contact.whatsappNumber.length >= 10;
}

export function buildWhatsAppUrl(
  message?: string,
  phoneNumber?: string
): string | null {
  const target = (
    phoneNumber || businessConfig.contact.whatsappNumber
  ).replace(/\D/g, "");
  if (target.length < 10) return null;
  const text =
    message ||
    "Hello Gautam Air Condition, I am interested in your AC products and services. Please share more details.";
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export const sizingFaqs: FaqItem[] = [
  {
    question: "Which cities and industrial areas does Gautam Air Condition serve?",
    answer:
      "Established in 2018, Gautam Air Condition serves Ankleshwar, Bharuch, and the wider Gujarat industrial belt from our two branches at Valiya Road (Ankleshwar) and Near ABC Circle (Bharuch).",
  },
  {
    question: "Which air conditioner brands and Split AC capacities do you offer?",
    answer:
      "We supply and install 12 leading brands: Daikin, Mitsubishi Electric, Blue Star, Cruise, O General, Carrier, Midea, Mitsubishi Heavy Duty, Voltas, Samsung, Toshiba, and Panasonic. Split AC capacities range from 1.0 TR to 3.0 TR, including Daikin (1.0/1.5/1.8/2.0 TR), O General (1.0/1.5/2.0/2.5/3.0 TR), Mitsubishi Heavy Duty (1.1/1.3/1.6/2.2 TR), and Panasonic, Cruise, Midea & Blue Star (1.0/1.5/2.0 TR).",
  },
  {
    question: "Do you handle commercial and industrial systems like VRV / VRF, Ducted, Package & Chiller units?",
    answer:
      "Yes. Alongside residential Split ACs, we supply and install 1-Way and 4-Way Cassette ACs (1.5 to 4.0 TR), Ceiling Mounted Concealed ACs (1.5 to 4.0 TR), Ceiling Mounted Ductable ACs (5.5 to 22 TR), Floor Mounted Package ACs (5.5 to 22.0 TR), VRV & VRF multi-zone systems, AHU units, and Air Cooled Chiller Units.",
  },
  {
    question: "What services and AMC support do your 30 technicians provide?",
    answer:
      "Under The Total Cooling Solution, we cover AC Sales, Professional Installation (including complete under-piping and ducting), quick Repairing for all major brands, and Annual Maintenance Contracts (AMC) for homes, offices, and industrial plants.",
  },
];

export const whyChooseUsBenefits = [
  {
    id: "established-2018",
    title: "Established in 2018",
    description:
      "Complete air conditioning solutions serving Ankleshwar, Bharuch, and the wider Gujarat industrial belt.",
    iconName: "ShieldCheck",
  },
  {
    id: "trained-technicians",
    title: "30 Trained Technicians",
    description:
      "Dedicated field team delivering clean installation, under-piping, fault diagnosis, and after-sales support.",
    iconName: "Wrench",
  },
  {
    id: "happy-clients",
    title: "4000+ Happy Clients",
    description:
      "Trusted by homes and leading enterprises across chemicals, pharma, agro, manufacturing, banking, and hospitality.",
    iconName: "Headphones",
  },
  {
    id: "projects-done",
    title: "156+ Projects Completed",
    description:
      "Proven delivery across residential villas, offices, showrooms, plants, factories, and process cooling areas.",
    iconName: "Compass",
  },
  {
    id: "leading-brands",
    title: "12 Global AC Brands",
    description:
      "Authorized supply across Daikin, Mitsubishi Electric & Heavy Duty, O General, Blue Star, Carrier, Voltas, Samsung, Toshiba, Panasonic, Cruise, and Midea.",
    iconName: "Award",
  },
  {
    id: "total-cooling",
    title: "Sales to Long-Term AMC",
    description:
      "Single-point responsibility covering AC Sales, Installation, Repairing, and Annual Maintenance Contracts.",
    iconName: "BadgeIndianRupee",
  },
  {
    id: "full-system-range",
    title: "Home to Industrial Range",
    description:
      "Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Floor Package, VRV / VRF, AHU, and Air Cooled Chillers.",
    iconName: "Snowflake",
  },
] as const;
