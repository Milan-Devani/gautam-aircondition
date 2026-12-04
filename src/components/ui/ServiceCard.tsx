"use client";

import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Droplets,
  Gauge,
  Settings,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import SpotlightCard from "@/components/ui/SpotlightCard";
import type { ServiceItem } from "@/data/services";
import { buildWhatsAppUrl } from "@/data/business";

const iconMap = {
  Wrench,
  Settings,
  ShieldCheck,
  Gauge,
  Droplets,
  Sparkles,
  Compass,
};

export default function ServiceCard({ service }: { service: ServiceItem }) {
  const Icon = iconMap[service.iconName];
  const whatsappUrl = buildWhatsAppUrl(
    `Hello Gautam Aircondition, I would like to book/enquire about ${service.title}.`
  );

  return (
    <SpotlightCard interactive className="flex flex-col justify-between p-6 group">
      <div>
        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy transition-colors duration-150 group-hover:bg-electric-blue group-hover:text-deep-navy">
          <Icon className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-bold text-deep-navy mb-2.5 group-hover:text-electric-blue transition-colors">
          {service.title}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed mb-5">
          {service.shortDescription}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-soft-silver">
        <Link
          href={`/services#${service.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-deep-navy hover:text-electric-blue transition-colors"
        >
          <span>Learn More</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
        <a
          href={whatsappUrl || `/contact?service=${encodeURIComponent(service.title)}`}
          target={whatsappUrl ? "_blank" : undefined}
          rel={whatsappUrl ? "noopener noreferrer" : undefined}
          className="rounded-full bg-ice-blue/70 px-3.5 py-1.5 text-xs font-semibold text-deep-navy hover:bg-electric-blue transition-colors"
        >
          Enquire
        </a>
      </div>
    </SpotlightCard>
  );
}
