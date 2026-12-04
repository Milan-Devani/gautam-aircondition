"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, Snowflake } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
  href: string;
}

const navItems: NavItem[] = [
  { id: "home", label: "Home", href: "/#home" },
  { id: "about", label: "About", href: "/#about" },
  { id: "services", label: "Services", href: "/#services" },
  { id: "products", label: "Products", href: "/#products" },
  { id: "offers", label: "Offers", href: "/#offers" },
  { id: "why-choose-us", label: "Why Choose Us", href: "/#why-choose-us" },
  { id: "contact", label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ScrollSpy for active homepage section indicator
  useEffect(() => {
    if (!isHome) return;

    const sectionIds = navItems.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isHome]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const useLightText = isHome && !scrolled;

  const isItemActive = (item: NavItem) => {
    if (isHome) return activeSection === item.id;
    return pathname === `/${item.id}` || pathname.startsWith(`/${item.id}/`);
  };

  return (
    <header
      className={cn(
        "site-header fixed top-0 inset-x-0 z-50 py-3 sm:py-4",
        useLightText
          ? "bg-transparent"
          : "glass-surface shadow-sm"
      )}
    >
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 focus-visible:rounded-lg"
          onClick={() => setIsOpen(false)}
        >
          <span
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-150",
              useLightText
                ? "bg-white/12 text-electric-blue border border-white/20"
                : "bg-deep-navy text-electric-blue"
            )}
          >
            <Snowflake className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span
              className={cn(
                "text-base sm:text-lg font-extrabold tracking-tight transition-colors",
                useLightText ? "text-white" : "text-deep-navy"
              )}
            >
              Gautam
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-electric-blue">
              Aircondition
            </span>
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150",
                  useLightText
                    ? active
                      ? "text-white bg-white/14"
                      : "text-ice-blue/85 hover:text-white hover:bg-white/10"
                    : active
                    ? "text-deep-navy bg-ice-blue/80 font-semibold"
                    : "text-slate-700 hover:text-deep-navy hover:bg-soft-silver/70"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop CTA + Mobile Toggle */}
        <div className="flex items-center gap-3">
          <Link
            href="/contact"
            className={cn(
              "button-feedback hidden sm:inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold",
              useLightText
                ? "bg-electric-blue text-deep-navy hover:bg-[#5acbf9] shadow-glow-blue"
                : "bg-deep-navy text-white hover:bg-[#0d2d57]"
            )}
          >
            <span>Get Quote</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <button
            type="button"
            className={cn(
              "button-feedback inline-flex lg:hidden items-center justify-center rounded-xl p-2.5",
              useLightText
                ? "text-white bg-white/10 hover:bg-white/20"
                : "text-deep-navy bg-soft-silver/70 hover:bg-ice-blue"
            )}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isOpen ? "Close menu" : "Open menu"}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <div
        id="mobile-nav-drawer"
        aria-hidden={!isOpen}
        className={cn(
          "absolute inset-x-0 top-full z-50 origin-top-right px-4 pt-2 transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-drawer)] lg:hidden",
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100"
            : "invisible -translate-y-1 scale-[0.98] opacity-0 pointer-events-none"
        )}
      >
        <div className="ml-auto w-full max-w-[22rem] space-y-1.5 rounded-3xl glass-surface p-3 shadow-glass">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setIsOpen(false)}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-2xl px-4 py-3 text-base font-medium transition-colors duration-150",
                  active
                    ? "bg-ice-blue text-deep-navy font-semibold"
                    : "text-slate-700 hover:bg-soft-silver/70 hover:text-deep-navy"
                )}
              >
                <span>{item.label}</span>
                {active && <span className="h-2 w-2 rounded-full bg-electric-blue" />}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-soft-silver">
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className="button-feedback flex w-full items-center justify-center gap-2 rounded-full bg-deep-navy px-5 py-3 text-sm font-semibold text-white hover:bg-[#0d2d57]"
            >
              <span>Request Showroom Quote</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
