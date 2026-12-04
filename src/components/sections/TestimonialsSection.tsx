"use client";

import { ExternalLink, MessageSquareQuote, Star } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import SpotlightCard from "@/components/ui/SpotlightCard";
import ActionButton from "@/components/ui/ActionButton";
import { verifiedReviews } from "@/data/testimonials";
import { businessConfig } from "@/data/business";

export default function TestimonialsSection() {
  const hasGoogleUrl = Boolean(
    businessConfig.googleReviewUrl || businessConfig.googleBusinessProfileUrl
  );
  const reviewHref =
    businessConfig.googleReviewUrl || businessConfig.googleBusinessProfileUrl;

  return (
    <section
      id="testimonials"
      className="relative py-24 lg:py-32 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Verified Feedback"
          title="Customer Comfort. Our Priority."
          description="Customer reviews will be shown here after they are verified."
          className="mb-14"
        />

        {verifiedReviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {verifiedReviews.map((review) => (
              <SpotlightCard key={review.id} className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 mb-4" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < review.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed italic mb-6">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-soft-silver pt-4 text-xs">
                  <div>
                    <p className="font-bold text-deep-navy text-sm">
                      {review.authorName}
                    </p>
                    {review.dateLabel && (
                      <p className="text-slate-500">{review.dateLabel}</p>
                    )}
                  </div>
                  {review.sourceUrl && (
                    <a
                      href={review.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-electric-blue hover:underline"
                    >
                      <span>{review.sourceLabel || "Google Review"}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </SpotlightCard>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-4xl rounded-[2rem] border border-soft-silver bg-gradient-to-br from-ice-blue/40 via-white to-soft-silver/40 p-8 sm:p-12 text-center shadow-sm">
            <div className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-deep-navy text-electric-blue shadow-sm">
              <MessageSquareQuote className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold text-deep-navy mb-3">
              Verified Google Reviews
            </h3>
            <p className="mx-auto max-w-2xl text-sm sm:text-base text-slate-600 leading-relaxed mb-7">
              We publish only genuine, verified customer reviews from our showroom and service clients. Connect your Google Business Profile link or add verified testimonials in{" "}
              <code className="rounded bg-soft-silver px-1.5 py-0.5 text-xs text-deep-navy">
                src/data/testimonials.ts
              </code>{" "}
              to showcase live customer stories here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {hasGoogleUrl && reviewHref ? (
                <ActionButton href={reviewHref} external variant="dark">
                  <span>View Google Reviews</span>
                  <ExternalLink className="h-4 w-4" />
                </ActionButton>
              ) : (
                <ActionButton href="#contact" variant="dark">
                  <span>Share Feedback With Us</span>
                </ActionButton>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
