"use client";

import { ExternalLink, Star } from "lucide-react";
import Image from "next/image";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import { verifiedReviews } from "@/data/testimonials";
import { businessConfig } from "@/data/business";

export default function TestimonialsSection() {
  const reviewHref =
    businessConfig.googleReviewUrl || businessConfig.googleBusinessProfileUrl;
  const { headline, description, industries, items } = businessConfig.clients;

  return (
    <section
      id="clients"
      aria-label="Our satisfied clients"
      className="border-t border-rule bg-paper-2 py-20 lg:py-24"
    >
      <div className="container-shell">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <SectionHeading
            align="left"
            title={`${headline}.`}
            description={description}
          />

          <div className="flex flex-wrap gap-2">
            {industries.map((industry) => (
              <span
                key={industry}
                className="rounded-control border border-rule bg-plate px-3 py-1.5 text-xs font-medium text-ink-2"
              >
                {industry}
              </span>
            ))}
          </div>
        </div>

        {/* 23 Verified Enterprise & Institutional Clients + 4000+ Summary Tile (24 equal tiles) */}
        <div data-reveal className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((client) => (
            <div
              key={client.name}
              className="surface-card p-4 sm:p-5 flex flex-col justify-between min-h-[104px]"
            >
              <div>
                {client.logoPath && (
                  <div className="relative mb-3 h-10 w-full max-w-[144px] sm:h-12">
                    <Image
                      data-skeleton-image="loading"
                      src={client.logoPath}
                      alt=""
                      fill
                      sizes="144px"
                      className="object-contain object-left"
                      unoptimized
                    />
                  </div>
                )}
                <p className="text-sm font-medium text-ink leading-snug break-words">
                  {client.name}
                </p>
              </div>
              <p className="mt-2 text-xs text-muted">{client.sector}</p>
            </div>
          ))}

          <div className="surface-card p-4 sm:p-5 bg-ink text-plate border-ink-2 flex flex-col justify-between min-h-[104px]">
            <p className="font-mono text-2xl sm:text-3xl font-medium tracking-tight text-accent tabular-nums">
              <AnimatedCounter value="4000+" />
            </p>
            <p className="mt-2 text-xs font-medium text-plate">Happy Clients</p>
          </div>
        </div>

        {verifiedReviews.length > 0 && (
          <div data-reveal className="mt-12 pt-10 border-t border-rule grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {verifiedReviews.map((review) => (
              <article
                key={review.id}
                className="surface-card p-6 flex flex-col justify-between"
              >
                <div>
                  <div
                    className="flex items-center gap-1 mb-4"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < review.rating
                            ? "fill-accent text-accent"
                            : "text-rule"
                        }`}
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-ink-2 leading-relaxed mb-6">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-rule pt-4 text-xs">
                  <div>
                    <p className="font-medium text-ink text-sm">
                      {review.authorName}
                    </p>
                    {review.dateLabel && (
                      <p className="text-muted">{review.dateLabel}</p>
                    )}
                  </div>
                  {review.sourceUrl && (
                    <a
                      href={review.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      <span>{review.sourceLabel || "Google review"}</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {verifiedReviews.length === 0 && reviewHref && (
          <div className="mt-8 surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-medium text-ink">
                Verified Google Business reviews
              </h3>
              <p className="mt-1 text-sm text-ink-2">
                Read published customer feedback directly on Google Maps.
              </p>
            </div>
            <ActionButton href={reviewHref} external variant="secondary">
              <span>View Google reviews</span>
              <ExternalLink className="h-4 w-4" strokeWidth={1.5} />
            </ActionButton>
          </div>
        )}
      </div>
    </section>
  );
}
