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
    <article className="service-tile surface-card">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <div className="min-w-0">
        <h3 className="text-2xl font-semibold text-ink">{service.title}</h3>
        <p className="mt-2 max-w-[48ch] text-base text-ink-2 leading-relaxed">
          {service.shortDescription}
        </p>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-x-5">
        <Link
          href={`/services#${service.slug}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink hover:underline"
        >
          View details
        </Link>
        <a
          href={whatsappUrl || `/contact?service=${encodeURIComponent(service.title)}`}
          target={whatsappUrl ? "_blank" : undefined}
          rel={whatsappUrl ? "noopener noreferrer" : undefined}
          className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline"
        >
          Enquire
        </a>
      </div>
    </article>
  );
}
