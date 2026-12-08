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
    <article className="service-row">
      <div className="inline-flex h-11 w-11 items-center justify-center rounded-control bg-accent-soft text-accent">
        <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <div className="min-w-0">
        <h3 className="text-xl font-semibold text-ink">{service.title}</h3>
        <p className="mt-1 max-w-[60ch] text-sm text-ink-2 leading-relaxed">
          {service.shortDescription}
        </p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 sm:col-start-auto sm:flex-col sm:items-end">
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
