"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, hasVerifiedWhatsApp } from "@/data/business";

export default function FloatingWhatsAppButton() {
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "/showroom-review";
  const [visible, setVisible] = useState(!isHome);

  useEffect(() => {
    if (!isHome) {
      setVisible(true);
      return;
    }

    const hero = document.getElementById("home");
    let threshold = 0;
    const onScroll = () => setVisible(window.scrollY > threshold);
    const measure = () => {
      threshold = hero ? hero.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 24
        : window.innerHeight * .75;
      onScroll();
    };
    const observer = new ResizeObserver(measure);
    if (hero) observer.observe(hero);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isHome]);

  if (!visible) return null;

  const whatsappHref = buildWhatsAppUrl(
    "Hello Gautam Air Condition, I am interested in your AC products and services. Please share more details."
  );

  if (hasVerifiedWhatsApp() && whatsappHref) {
    return (
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Message Gautam Air Condition on WhatsApp"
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
      aria-label="Send an enquiry to Gautam Air Condition"
      className="fixed bottom-5 right-5 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-control border border-rule bg-ink px-4 py-2.5 text-sm font-medium text-plate shadow-elevated transition-colors duration-150 hover:bg-accent hover:text-accent-ink"
    >
      <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span className="hidden sm:inline">Enquire now</span>
    </Link>
  );
}
