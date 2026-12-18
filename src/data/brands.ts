export interface BrandItem {
  id: string;
  name: string;
  logo: string;
  logoCaption?: string;
  tagline: string;
  isActive: boolean;
}

/**
 * Leading air conditioning brands offered by Gautam Air Condition.
 */
export const brands: BrandItem[] = [
  {
    id: "daikin",
    name: "Daikin",
    logo: "/images/brands/daikin.png",
    tagline: "1.0 / 1.5 / 1.8 / 2.0 TR & VRV",
    isActive: true,
  },
  {
    id: "mitsubishi-electric",
    name: "Mitsubishi Electric",
    logo: "/images/brands/mitsubishi-electric.png",
    tagline: "Precision Cooling & VRF",
    isActive: true,
  },
  {
    id: "blue-star",
    name: "Blue Star",
    logo: "/images/brands/bluestar.png",
    tagline: "1.0 / 1.5 / 2.0 TR & Commercial",
    isActive: true,
  },
  {
    id: "cruise",
    name: "Cruise",
    logo: "/images/brands/cruise.png",
    tagline: "1.0 / 1.5 / 2.0 TR Tropical Cooling",
    isActive: true,
  },
  {
    id: "o-general",
    name: "O General",
    logo: "/images/brands/o-general.png",
    logoCaption: "Fujitsu General Limited",
    tagline: "1.0 / 1.5 / 2.0 / 2.5 / 3.0 TR",
    isActive: true,
  },
  {
    id: "carrier",
    name: "Carrier",
    logo: "/images/brands/carrier.png",
    tagline: "Residential, Ductable & Chillers",
    isActive: true,
  },
  {
    id: "midea",
    name: "Midea",
    logo: "/images/brands/midea.png",
    tagline: "1.0 / 1.5 / 2.0 TR & VRF",
    isActive: true,
  },
  {
    id: "mitsubishi-heavy-duty",
    name: "Mitsubishi Heavy Duty",
    logo: "/images/brands/mitsubishi-heavy-duty.png",
    tagline: "1.1 / 1.3 / 1.6 / 2.2 TR Heavy Duty",
    isActive: true,
  },
  {
    id: "voltas",
    name: "Voltas",
    logo: "/images/brands/voltas.png",
    tagline: "All-Weather & Commercial Cooling",
    isActive: true,
  },
  {
    id: "samsung",
    name: "Samsung",
    logo: "/images/brands/samsung.png",
    tagline: "Wind-Free Cassette & Split AC",
    isActive: true,
  },
  {
    id: "toshiba",
    name: "Toshiba",
    logo: "/images/brands/toshiba.png",
    tagline: "Leading Innovation & VRF Systems",
    isActive: true,
  },
  {
    id: "panasonic",
    name: "Panasonic",
    logo: "/images/brands/panasonic.png",
    tagline: "1.0 / 1.5 / 2.0 TR Clean Air",
    isActive: true,
  },
];
