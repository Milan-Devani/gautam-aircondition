export interface BrandItem {
  id: string;
  name: string;
  logo: string;
  tagline: string;
  isActive: boolean;
}

/**
 * Potential brand assets from the brief. Keep every brand inactive until the
 * showroom confirms it is currently offered.
 */
export const brands: BrandItem[] = [
  { id: "daikin", name: "Daikin", logo: "/images/brands/daikin.svg", tagline: "Precision Climate Control", isActive: false },
  { id: "lg", name: "LG", logo: "/images/brands/lg.svg", tagline: "Dual Inverter Cooling", isActive: false },
  { id: "samsung", name: "Samsung", logo: "/images/brands/samsung.svg", tagline: "Digital Air Engineering", isActive: false },
  { id: "voltas", name: "Voltas", logo: "/images/brands/voltas.svg", tagline: "All-Weather Performance", isActive: false },
  { id: "blue-star", name: "Blue Star", logo: "/images/brands/bluestar.svg", tagline: "Residential & Commercial", isActive: false },
  { id: "carrier", name: "Carrier", logo: "/images/brands/carrier.svg", tagline: "Heavy-Duty Air Systems", isActive: false },
  { id: "hitachi", name: "Hitachi", logo: "/images/brands/hitachi.svg", tagline: "Japanese Cooling Craft", isActive: false },
  { id: "panasonic", name: "Panasonic", logo: "/images/brands/panasonic.svg", tagline: "Clean Indoor Air", isActive: false },
  { id: "lloyd", name: "Lloyd", logo: "/images/brands/lloyd.svg", tagline: "Contemporary Home Cooling", isActive: false },
  { id: "haier", name: "Haier", logo: "/images/brands/haier.svg", tagline: "Fast-Chill Comfort", isActive: false },
];
