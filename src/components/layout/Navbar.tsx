"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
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
      setScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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

  const isItemActive = (item: NavItem) => {
    if (isHome) return activeSection === item.id;
    return pathname === `/${item.id}` || pathname.startsWith(`/${item.id}/`);
  };

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-50 transition-colors duration-150",
        scrolled
          ? "bg-paper border-b border-rule"
          : "bg-transparent border-b border-transparent"
      )}
    >
      <nav
        aria-label="Main navigation"
        className="container-shell flex h-16 sm:h-[72px] items-center justify-between gap-4"
      >
        <Link
          href="/"
          aria-label="Gautam Aircondition home"
          onClick={() => setIsOpen(false)}
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="5"
              width="24"
              height="14"
              rx="4"
              stroke="currentColor"
              strokeWidth="1.75"
              className="text-ink"
            />
            <path
              d="M6 15H22"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-accent"
            />
            <path
              d="M8 22.5C10.5 21 13.5 21 16 22.5C18.5 24 21 24 22.5 22.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-accent"
            />
          </svg>
          <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-ink">
            Gautam Aircondition
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-accent-soft text-ink"
                    : "text-ink-2 hover:bg-paper-2 hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/contact"
            className="btn-primary hidden sm:inline-flex min-h-[40px] px-4 text-sm"
          >
            Get quote
          </Link>

          <button
            type="button"
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-control border border-rule bg-plate text-ink transition-colors duration-150 hover:bg-paper-2"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isOpen ? "Close menu" : "Open menu"}
          >
            {isOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </nav>

      <div
        id="mobile-nav-drawer"
        aria-hidden={!isOpen}
        className={cn(
          "lg:hidden border-b border-rule bg-plate px-4 pb-5 pt-2 transition-[opacity,transform,visibility] duration-200 ease-out",
          isOpen
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-1 opacity-0 pointer-events-none hidden"
        )}
      >
        <div className="container-shell flex flex-col gap-1 px-0">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setIsOpen(false)}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "rounded-control px-4 py-3 text-base font-medium transition-colors duration-150",
                  active
                    ? "bg-accent-soft text-ink"
                    : "text-ink-2 hover:bg-paper-2 hover:text-ink"
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="mt-2 border-t border-rule pt-3">
            <Link
              href="/contact"
              onClick={() => setIsOpen(false)}
              className="btn-primary w-full"
            >
              Request showroom quote
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
