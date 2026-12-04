"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, hasVerifiedWhatsApp } from "@/data/business";

export default function FloatingWhatsAppButton() {
  const whatsappHref = buildWhatsAppUrl(
    "Hello Gautam Aircondition, I am interested in your AC products and services. Please share more details."
  );

  const isWhatsAppConfigured = hasVerifiedWhatsApp();

  if (isWhatsAppConfigured && whatsappHref) {
    return (
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Gautam Aircondition on WhatsApp"
        className="button-feedback fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:shadow-xl focus-visible:ring-2 focus-visible:ring-electric-blue"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp Enquiry</span>
      </a>
    );
  }

  return (
    <Link
      href="/contact"
      aria-label="Enquire with Gautam Aircondition"
      className="button-feedback fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-deep-navy px-4 py-3 text-sm font-semibold text-white shadow-glass border border-electric-blue/30 hover:bg-[#0d2d57]"
    >
      <MessageCircle className="h-5 w-5 text-electric-blue" />
      <span className="hidden sm:inline">Quick Enquiry</span>
    </Link>
  );
}
