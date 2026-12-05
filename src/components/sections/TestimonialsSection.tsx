"use client";

import { ExternalLink, Star } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import { verifiedReviews } from "@/data/testimonials";
import { businessConfig } from "@/data/business";

export default function TestimonialsSection() {
  const reviewHref =
    businessConfig.googleReviewUrl || businessConfig.googleBusinessProfileUrl;

  if (verifiedReviews.length === 0 && !reviewHref) {
    return null;
  }

  return (
    <section
      id="testimonials"
      className="border-t border-rule bg-paper py-20 lg:py-24"
    >
      <div className="container-shell">
        <SectionHeading
          align="left"
          title="Customer feedback."
          description="Verified customer reviews from Gautam Aircondition buyers and service visits."
          className="mb-10"
        />

        {verifiedReviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
        ) : (
          reviewHref && (
            <div className="surface-card p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <h3 className="text-lg font-medium text-ink">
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
          )
        )}
      </div>
    </section>
  );
}
