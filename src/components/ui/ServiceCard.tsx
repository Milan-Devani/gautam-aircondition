"use client";

import Link from "next/link";
import {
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
    `Hello Gautam Air Condition, I would like to book or enquire about ${service.title}.`
  );

  return (
    <SpotlightCard interactive className="flex flex-col justify-between p-6">
      <div>
        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-control border border-rule bg-paper-2 text-ink-2">
          <Icon className="h-4 w-4" strokeWidth={1.5} />
        </div>
        <h3 className="text-xl font-medium text-ink mb-2">{service.title}</h3>
        <p className="text-sm text-ink-2 leading-relaxed mb-5">
          {service.shortDescription}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-rule">
        <Link
          href={`/services#${service.slug}`}
          className="text-sm font-medium text-ink hover:text-accent transition-colors duration-150"
        >
          View details
        </Link>
        <a
          href={whatsappUrl || `/contact?service=${encodeURIComponent(service.title)}`}
          target={whatsappUrl ? "_blank" : undefined}
          rel={whatsappUrl ? "noopener noreferrer" : undefined}
          className="rounded-control border border-rule bg-paper-2 px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors duration-150"
        >
          Enquire
        </a>
      </div>
    </SpotlightCard>
  );
}
