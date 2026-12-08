export type ProductCategory =
  | "Split AC"
  | "Cassette AC"
  | "Ducted AC"
  | "Package AC"
  | "VRV & VRF Systems"
  | "Chiller Systems";

export interface ProductItem {
  id: string;
  slug: string;
  category: ProductCategory;
  brand: string;
  modelName: string;
  tagline: string;
  coolingCapacityLabel: string;
  energyRatingLabel: string;
  inverterInfo: string;
  specifications: { label: string; value: string }[];
  highlights: string[];
  priceDisplay: string;
  image: string;
  isCatalogTemplate: boolean;
}

export const productCategories: ProductCategory[] = [
  "Split AC",
  "Cassette AC",
  "Ducted AC",
  "Package AC",
  "VRV & VRF Systems",
  "Chiller Systems",
];

export const products: ProductItem[] = [
  {
    id: "vrv-vrf-system",
    slug: "vrv-vrf-system",
    category: "VRV & VRF Systems",
    brand: "Multi-Zone Cooling Solutions",
    modelName: "VRV & VRF System",
    tagline:
      "Variable refrigerant flow (VRF) is a highly efficient, highly versatile air conditioning technology where one outdoor unit serves many indoor units for independent zone comfort.",
    coolingCapacityLabel: "Multi-zone custom tonnage",
    energyRatingLabel: "High-efficiency VRF technology",
    inverterInfo: "Individual temperature control for every zone",
    specifications: [
      {
        label: "Architecture",
        value: "One outdoor unit connects to many indoor units",
      },
      {
        label: "Zone Comfort",
        value: "Individual temperature control for every zone",
      },
      {
        label: "Installation Scope",
        value: "Complete under-piping and installation by our team",
      },
      {
        label: "Ideal For",
        value: "Bungalows, offices and industry",
      },
      {
        label: "Service Coverage",
        value: "Ankleshwar, Bharuch & Gujarat industrial belt",
      },
    ],
    highlights: [
      "One outdoor unit connects to many indoor units",
      "Individual temperature control for every zone",
      "Complete under-piping and installation by our team",
      "Ideal for bungalows, offices and industry",
    ],
    priceDisplay: "Request project quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/vrv-vrf-system.webp",
    isCatalogTemplate: false,
  },
  {
    id: "air-cooled-chiller-unit",
    slug: "air-cooled-chiller-unit",
    category: "Chiller Systems",
    brand: "Industrial & Process Cooling",
    modelName: "Air Cooled Chiller Unit",
    tagline:
      "Propeller fans draw ambient air over a finned coil, condensing refrigerant and releasing heat for steady large-building and industrial process cooling.",
    coolingCapacityLabel: "Available in a wide range",
    energyRatingLabel: "Continuous industrial cooling",
    inverterInfo: "Uniform airflow over finned condenser coil",
    specifications: [
      {
        label: "Capacity Range",
        value: "Available in a wide range of capacities",
      },
      {
        label: "Working Principle",
        value:
          "Propeller fans draw ambient air over a finned coil to condense refrigerant",
      },
      {
        label: "Thermal Stability",
        value: "Uniform airflow over the coil keeps cooling steady",
      },
      {
        label: "Ideal For",
        value: "Large buildings, plants and process cooling",
      },
      {
        label: "Lifecycle Support",
        value: "Supply, commissioning, repairing and industrial AMC",
      },
    ],
    highlights: [
      "Suited to large buildings, plants and process cooling",
      "Uniform airflow over the coil keeps cooling steady",
      "Available in a wide range of capacities",
    ],
    priceDisplay: "Request industrial quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/air-cooled-chiller-unit.webp",
    isCatalogTemplate: false,
  },
  {
    id: "split-ac",
    slug: "split-ac",
    category: "Split AC",
    brand: "Daikin · O General · Mitsubishi · Blue Star & More",
    modelName: "Split AC",
    tagline:
      "Quiet to run and free of large motors, ideal for bedrooms and study areas without disturbing sleep or concentration.",
    coolingCapacityLabel: "1.0 TR to 3.0 TR",
    energyRatingLabel: "7 leading brands stocked",
    inverterInfo: "Quiet operation for bedrooms & study areas",
    specifications: [
      {
        label: "Daikin Capacities",
        value: "1.0 / 1.5 / 1.8 / 2.0 TR",
      },
      {
        label: "O General Capacities",
        value: "1.0 / 1.5 / 2.0 / 2.5 / 3.0 TR",
      },
      {
        label: "Mitsubishi Heavy Duty",
        value: "1.1 / 1.3 / 1.6 / 2.2 TR",
      },
      {
        label: "Panasonic, Cruise, Midea & Blue Star",
        value: "1.0 / 1.5 / 2.0 TR",
      },
      {
        label: "Ideal For",
        value: "Homes, bedrooms, study areas, apartments and offices",
      },
    ],
    highlights: [
      "Quiet to run and free of large indoor motors",
      "Ideal for bedrooms and study areas without disturbing sleep or concentration",
      "Available from 1.0 TR to 3.0 TR across Daikin, O General, Mitsubishi Heavy Duty, Panasonic, Cruise, Midea, and Blue Star",
      "Includes professional installation, copper piping and AMC options",
    ],
    priceDisplay: "Request showroom quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/split-ac.webp",
    isCatalogTemplate: false,
  },
  {
    id: "1-way-cassette-ac",
    slug: "1-way-cassette-ac",
    category: "Cassette AC",
    brand: "Wind-Free Slim Ceiling Series",
    modelName: "1 Way Cassette AC",
    tagline:
      "Wind-free cooling keeps the room comfortable without the unpleasant feeling of cold wind, gently dispersing cool air through thousands of micro air holes.",
    coolingCapacityLabel: "1.5 TR | 2.0 TR | 3.0 TR",
    energyRatingLabel: "Micro-hole wind-free airflow",
    inverterInfo: "Slim ceiling design for offices, shops and homes",
    specifications: [
      {
        label: "Available Capacities",
        value: "1.5 TR | 2.0 TR | 3.0 TR",
      },
      {
        label: "Air Dispersion",
        value:
          "Cool air gently dispersed through thousands of micro air holes",
      },
      {
        label: "Profile",
        value: "Slim ceiling design preserving wall space",
      },
      {
        label: "Ideal For",
        value: "Offices, shops and homes",
      },
    ],
    highlights: [
      "Wind-free cooling avoids direct unpleasant cold drafts",
      "Cool air is gently dispersed through thousands of micro air holes",
      "Slim ceiling design for offices, shops and homes",
    ],
    priceDisplay: "Request showroom quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/1-way-cassette-ac.webp",
    isCatalogTemplate: false,
  },
  {
    id: "4-way-cassette-ac",
    slug: "4-way-cassette-ac",
    category: "Cassette AC",
    brand: "Four-Side Ceiling Series",
    modelName: "4 Way Cassette AC",
    tagline:
      "4-way airflow to suit large open areas, fitted neatly into the ceiling with the latest fan technology.",
    coolingCapacityLabel: "1.5 TR | 2.0 TR | 3.0 TR | 4.0 TR",
    energyRatingLabel: "4-side uniform distribution",
    inverterInfo: "Latest ceiling fan technology for open spaces",
    specifications: [
      {
        label: "Available Capacities",
        value: "1.5 TR | 2.0 TR | 3.0 TR | 4.0 TR",
      },
      {
        label: "Airflow Pattern",
        value: "Distributes air through four sides for optimum comfort",
      },
      {
        label: "Integration",
        value: "Fitted neatly into false ceilings with latest fan technology",
      },
      {
        label: "Ideal For",
        value: "Showrooms, halls, offices and restaurants",
      },
    ],
    highlights: [
      "Distributes air through four sides for optimum comfort",
      "Ideal for showrooms, halls, offices and restaurants",
      "Available in 1.5 TR, 2.0 TR, 3.0 TR, and 4.0 TR",
    ],
    priceDisplay: "Request showroom quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/4-way-cassette-ac.webp",
    isCatalogTemplate: false,
  },
  {
    id: "ceiling-mounted-concealed-ac",
    slug: "ceiling-mounted-concealed-ac",
    category: "Ducted AC",
    brand: "Concealed Ductwork Series",
    modelName: "Ceiling Mounted Concealed AC",
    tagline:
      "A ceiling concealed duct type air conditioner cools spaces through a network of concealed ductwork while keeping interiors clean.",
    coolingCapacityLabel: "1.5 TR | 2.0 TR | 3.0 TR | 4.0 TR",
    energyRatingLabel: "Concealed ceiling ductwork",
    inverterInfo: "Only supply grilles visible in room",
    specifications: [
      {
        label: "Available Capacities",
        value: "1.5 TR | 2.0 TR | 3.0 TR | 4.0 TR",
      },
      {
        label: "Distribution",
        value: "Network of concealed ceiling ductwork",
      },
      {
        label: "Interior Finish",
        value: "Only the supply grilles are visible, keeping interiors clean",
      },
      {
        label: "Ideal For",
        value: "Homes, bungalows and offices",
      },
    ],
    highlights: [
      "Only the supply grilles are visible, keeping interiors clean",
      "Suited to homes, bungalows and offices",
      "Available in 1.5 TR, 2.0 TR, 3.0 TR, and 4.0 TR",
    ],
    priceDisplay: "Request showroom quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/ceiling-mounted-concealed-ac.webp",
    isCatalogTemplate: false,
  },
  {
    id: "ceiling-mounted-ductable-ac",
    slug: "ceiling-mounted-ductable-ac",
    category: "Ducted AC",
    brand: "Centralised High-Capacity Ducting",
    modelName: "Ceiling Mounted Ductable AC",
    tagline:
      "Practically invisible cooling where only the air supply grilles in the ceiling or wall are seen, with programmable grilles regulating airflow in each room.",
    coolingCapacityLabel: "5.5 | 8.5 | 8.75 | 11 | 17 | 22 TR",
    energyRatingLabel: "5.5 TR to 22 TR range",
    inverterInfo: "Programmable grilles regulate room airflow",
    specifications: [
      {
        label: "Available Capacities",
        value: "5.5 | 8.5 | 8.75 | 11 | 17 | 22 TR",
      },
      {
        label: "Visibility",
        value:
          "Practically invisible: only air supply grilles in ceiling or wall are seen",
      },
      {
        label: "Air Regulation",
        value: "Programmable grilles regulate the air flow in each room",
      },
      {
        label: "Ideal For",
        value: "Large residences, commercial and industrial premises",
      },
    ],
    highlights: [
      "Programmable grilles regulate the air flow in each room",
      "Suited to large residences, commercial and industrial premises",
      "Available across 5.5, 8.5, 8.75, 11, 17, and 22 TR",
    ],
    priceDisplay: "Request project quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/ceiling-mounted-ductable-ac.webp",
    isCatalogTemplate: false,
  },
  {
    id: "floor-mounted-package-ac",
    slug: "floor-mounted-package-ac",
    category: "Package AC",
    brand: "Heavy-Duty Floor Standing Series",
    modelName: "Floor Mounted Package AC",
    tagline:
      "Powerful and efficient units offering fast, affordable installation and strong temperature control across large commercial and industrial spaces.",
    coolingCapacityLabel: "5.5 TR to 22.0 TR",
    energyRatingLabel: "High-capacity floor unit",
    inverterInfo: "Fast installation & efficient temperature control",
    specifications: [
      {
        label: "Available Capacities",
        value: "5.5 TR to 22.0 TR",
      },
      {
        label: "Cost & Budget",
        value: "A highly affordable unit, with models to suit any budget",
      },
      {
        label: "Deployment",
        value: "Fast and affordable to install",
      },
      {
        label: "Performance",
        value: "Powerful and efficient temperature control",
      },
    ],
    highlights: [
      "A highly affordable unit, with models to suit any budget",
      "Fast and affordable to install",
      "Powerful and efficient temperature control from 5.5 TR to 22.0 TR",
    ],
    priceDisplay: "Request showroom quote · Ankleshwar & Bharuch",
    image: "/images/ac/catalog/floor-mounted-package-ac.webp",
    isCatalogTemplate: false,
  },
];

export function getProductBySlug(slug: string): ProductItem | undefined {
  return products.find((product) => product.slug === slug);
}

export function getCategorySlug(category: ProductCategory): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
