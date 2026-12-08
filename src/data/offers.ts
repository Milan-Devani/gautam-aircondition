export interface OfferItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  enquiryTopic: string;
  image: string;
  isActive: boolean;
}

/**
 * Editable Showroom Offers
 * Update with verified seasonal promotions or installation packages from Gautam Air Condition.
 * Avoid unverified discount percentages or artificial countdown timers.
 */
/** Add only current, approved offers or packages here. */
export const offers: OfferItem[] = [];
