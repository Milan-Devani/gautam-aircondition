"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MessageCircle, Snowflake, Zap } from "lucide-react";
import SpotlightCard from "@/components/ui/SpotlightCard";
import type { ProductItem } from "@/data/products";
import { buildWhatsAppUrl } from "@/data/business";

export default function ProductCard({ product }: { product: ProductItem }) {
  const whatsappUrl = buildWhatsAppUrl(
    `Hello Gautam Aircondition, I am interested in ${product.brand} ${product.modelName} (${product.category}). Please share showroom pricing and exact specifications.`
  );

  return (
    <SpotlightCard interactive className="flex flex-col justify-between p-5 group">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-ice-blue/70 via-white to-soft-silver/70 mb-5"
        >
          <Image
            src={product.image}
            alt={`${product.brand} ${product.modelName} - ${product.category} at Gautam Aircondition`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-[220ms] ease-[var(--ease-out)] group-hover:scale-[1.02]"
          />
          <span className="absolute top-3 left-3 rounded-full bg-deep-navy/85 backdrop-blur-md px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
            {product.category}
          </span>
        </Link>

        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-electric-blue mb-1">
            {product.brand}
          </p>
          <h3 className="text-xl font-bold text-deep-navy leading-snug mb-2">
            <Link
              href={`/products/${product.slug}`}
              className="hover:text-electric-blue transition-colors"
            >
              {product.modelName}
            </Link>
          </h3>
          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        <div className="space-y-2 border-t border-soft-silver pt-3 mb-5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Snowflake className="h-3.5 w-3.5 text-electric-blue shrink-0" />
            <span>{product.coolingCapacityLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-electric-blue shrink-0" />
            <span>{product.inverterInfo}</span>
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-deep-navy/75 mb-3">
          {product.priceDisplay}
        </p>
        <div className="flex items-center gap-2.5">
          <Link
            href={`/products/${product.slug}`}
            className="button-feedback flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-deep-navy px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0d2d57]"
          >
            View Details
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <a
            href={
              whatsappUrl ||
              `/contact?topic=${encodeURIComponent(product.category)}`
            }
            target={whatsappUrl ? "_blank" : undefined}
            rel={whatsappUrl ? "noopener noreferrer" : undefined}
            className="button-feedback inline-flex items-center justify-center gap-1.5 rounded-full border border-deep-navy/15 bg-ice-blue/40 px-4 py-2.5 text-xs sm:text-sm font-semibold text-deep-navy hover:bg-electric-blue hover:text-deep-navy hover:border-electric-blue"
            aria-label={`Enquire about ${product.brand} ${product.modelName}`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Enquire</span>
          </a>
        </div>
      </div>
    </SpotlightCard>
  );
}
