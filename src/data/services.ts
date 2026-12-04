export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  detailedDescription: string;
  highlights: string[];
  iconName:
    | "Wrench"
    | "Settings"
    | "ShieldCheck"
    | "Gauge"
    | "Droplets"
    | "Sparkles"
    | "Compass";
}

/** Add only services that Gautam Aircondition has confirmed it currently provides. */
export const services: ServiceItem[] = [];
