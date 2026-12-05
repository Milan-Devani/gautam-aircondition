"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, hasVerifiedWhatsApp } from "@/data/business";

export default function FloatingWhatsAppButton() {
  const whatsappHref = buildWhatsAppUrl(
    "Hello Gautam Aircondition, I am interested in your AC products and services. Please share more details."
  );

  if (hasVerifiedWhatsApp() && whatsappHref) {
    return (
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message Gautam Aircondition on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-control border border-rule bg-ink px-4 py-2.5 text-sm font-medium text-plate shadow-elevated transition-colors duration-150 hover:bg-accent hover:text-accent-ink"
      >
        <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <span className="hidden sm:inline">WhatsApp enquiry</span>
      </a>
    );
  }

  return (
    <Link
      href="/contact"
      aria-label="Send an enquiry to Gautam Aircondition"
      className="fixed bottom-5 right-5 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-control border border-rule bg-ink px-4 py-2.5 text-sm font-medium text-plate shadow-elevated transition-colors duration-150 hover:bg-accent hover:text-accent-ink"
    >
      <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span className="hidden sm:inline">Enquire now</span>
    </Link>
  );
}
