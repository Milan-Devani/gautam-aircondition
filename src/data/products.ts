export type ProductCategory =
  | "Split AC"
  | "Window AC"
  | "Inverter AC"
  | "Commercial AC"
  | "Cassette AC"
  | "Tower AC";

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
  "Window AC",
  "Inverter AC",
  "Commercial AC",
  "Cassette AC",
  "Tower AC",
];

/**
 * Add only current, showroom-verified listings here. The launch catalog is empty
 * until Gautam Aircondition supplies real brands, model details, specifications,
 * pricing and availability.
 */
export const products: ProductItem[] = [];

export function getProductBySlug(slug: string): ProductItem | undefined {
  return products.find((product) => product.slug === slug);
}

export function getCategorySlug(category: ProductCategory): string {
  return category.toLowerCase().replace(/\s+/g, "-");
}
