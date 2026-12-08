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

export const services: ServiceItem[] = [
  {
    id: "ac-sales",
    slug: "ac-sales",
    title: "AC Sales",
    shortDescription:
      "Wide range of air conditioners from leading brands, matched to your space and budget.",
    detailedDescription:
      "Authorized supply of leading-brand air conditioning equipment across Ankleshwar, Bharuch, and the Gujarat industrial belt. From a single Split AC for a bedroom to Cassette, Concealed, Ductable, Floor Mounted Package, VRV / VRF, AHU, and Air Cooled Chiller units, we match capacity and efficiency to your space and budget.",
    highlights: [
      "12 global brands including Daikin, O General, Mitsubishi Electric & Heavy Duty, Blue Star, Carrier, and Voltas",
      "Exact tonnage consultation for homes, offices, showrooms, restaurants, and industrial plants",
      "Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Package, VRV / VRF & Chiller systems",
    ],
    iconName: "ShieldCheck",
  },
  {
    id: "installation",
    slug: "installation",
    title: "Installation",
    shortDescription:
      "Professional installation of split, cassette, AHU, VRV / VRF and ducted systems, with complete piping work.",
    detailedDescription:
      "Complete mechanical installation executed by our 30 trained technicians across Ankleshwar, Bharuch, and Gujarat industrial estates. We handle residential wall-mounted split installations as well as commercial cassette ceilings, concealed ductwork, AHU units, and multi-zone VRV / VRF under-piping and commissioning.",
    highlights: [
      "Split, cassette, AHU, VRV / VRF, package, and centralised ducted system installation",
      "Complete insulated copper under-piping, drain piping, and pressure testing",
      "Backed by 156+ completed residential, commercial, and industrial cooling projects",
    ],
    iconName: "Wrench",
  },
  {
    id: "repairing",
    slug: "repairing",
    title: "Repairing",
    shortDescription:
      "Quick diagnosis and repair by trained technicians for all major brands and system types.",
    detailedDescription:
      "Timely breakdown diagnosis and dependable repair support for residential, commercial, and industrial cooling equipment. Our technicians stationed at both our Ankleshwar and Bharuch branches service all major AC brands and system architectures with strong after-sales support.",
    highlights: [
      "Quick fault diagnosis and repair across all major air conditioning brands",
      "Covers Split, Cassette, Ducted, Floor Package, VRV / VRF, AHU, and Chiller systems",
      "Dedicated local technician dispatch across Ankleshwar and Bharuch",
    ],
    iconName: "Gauge",
  },
  {
    id: "amc",
    slug: "amc",
    title: "AMC",
    shortDescription:
      "Annual Maintenance Contracts for homes, offices and industrial units to keep systems trouble-free.",
    detailedDescription:
      "Long-term preventive Annual Maintenance Contracts (AMC) tailored for residential homes, banks, hospitality venues, offices, chemical plants, and pharmaceutical facilities. Scheduled inspections keep airflow steady, reduce power consumption, and prevent peak-summer downtime.",
    highlights: [
      "Scheduled preventive maintenance for homes, offices, and industrial plants",
      "Filter, evaporator coil, condenser, airflow, and electrical health inspections",
      "Trusted by 4000+ happy clients across Gujarat's industrial and commercial sectors",
    ],
    iconName: "Settings",
  },
];
