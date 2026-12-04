export interface VerifiedReview {
  id: string;
  authorName: string;
  rating: number;
  reviewText: string;
  dateLabel?: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

/**
 * Verified customer reviews only.
 * Leave empty until genuine customer reviews from Google Business Profile or verified
 * customers are added here. Do not publish fabricated reviews or ratings.
 */
export const verifiedReviews: VerifiedReview[] = [];
