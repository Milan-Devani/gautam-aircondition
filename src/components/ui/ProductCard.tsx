"use client";

import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Snowflake, Zap } from "lucide-react";
import SpotlightCard from "@/components/ui/SpotlightCard";
import type { ProductItem } from "@/data/products";
import { buildWhatsAppUrl } from "@/data/business";

export default function ProductCard({ product }: { product: ProductItem }) {
  const whatsappUrl = buildWhatsAppUrl(
    `Hello Gautam Air Condition, I am interested in ${product.modelName} (${product.category} - ${product.coolingCapacityLabel}). Please share pricing, brand options, and installation details.`
  );

  return (
    <SpotlightCard interactive className="product-tile flex flex-col justify-between p-5 sm:p-6">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="product-tile-image relative block aspect-[4/3] w-full overflow-hidden rounded-card bg-plate mb-5"
        >
          <Image
            src={product.image}
            alt={`${product.modelName} (${product.category}) — Gautam Air Condition Ankleshwar & Bharuch`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            quality={90}
            className="object-contain p-2"
          />
        </Link>

        <div className="mb-4">
          <p className="text-sm text-muted mb-1">{product.category} / {product.brand}</p>
          <h3 className="text-xl font-semibold text-ink leading-snug mb-2">
            <Link
              href={`/products/${product.slug}`}
              className="hover:text-accent transition-colors duration-150"
            >
              {product.modelName}
            </Link>
          </h3>
          <p className="text-sm text-ink-2 line-clamp-2 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        <div className="space-y-2 border-t border-rule pt-3 mb-5 text-sm text-ink-2">
          <div className="flex items-center gap-2">
            <Snowflake className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
            <span>{product.coolingCapacityLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
            <span>{product.inverterInfo}</span>
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted mb-3">{product.priceDisplay}</p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/products/${product.slug}`}
              className="btn-primary text-sm"
          >
            View details
          </Link>
          <a
            href={
              whatsappUrl ||
              `/contact?topic=${encodeURIComponent(product.category)}`
            }
            target={whatsappUrl ? "_blank" : undefined}
            rel={whatsappUrl ? "noopener noreferrer" : undefined}
            className="btn-secondary text-sm px-4"
            aria-label={`Enquire about ${product.modelName}`}
          >
            <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Enquire</span>
          </a>
        </div>
      </div>
    </SpotlightCard>
  );
}
