"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { businessConfig } from "@/data/business";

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
  { id: "brands", label: "Brands", href: "/#brands" },
  { id: "clients", label: "Clients", href: "/#clients" },
  { id: "why-choose-us", label: "Why Choose Us", href: "/#why-choose-us" },
  { id: "contact", label: "Contact Us", href: "/#contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [isOpen, setIsOpen] = useState(false);
  const [showGlass, setShowGlass] = useState(false);
  const [overDarkScene, setOverDarkScene] = useState(true);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const showroom = isHome ? document.getElementById("home") : null;
    const stage = showroom?.querySelector<HTMLElement>("[data-showroom-stage]");
    const handleScroll = () => {
      if (!showroom || !stage) {
        setShowGlass(true);
        return;
      }
      // Match the cinematic timeline's "bottom bottom" end point.
      // Static fallbacks stay transparent until the showroom leaves view.
      const distance = Math.max(1, showroom.offsetHeight - stage.offsetHeight);
      const progress = Math.max(0, -showroom.getBoundingClientRect().top / distance);
      // The dark storefront gives way to the light showroom interior.
      setOverDarkScene(showroom.dataset.static !== "true" && progress < 0.15);
      const endHeight = showroom.dataset.static === "true" ? 72 : stage.offsetHeight;
      setShowGlass(showroom.getBoundingClientRect().bottom <= endHeight + 1);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    const observer = new ResizeObserver(handleScroll);
    if (showroom) observer.observe(showroom);
    if (stage) observer.observe(stage);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      observer.disconnect();
    };
  }, [isHome]);

  useEffect(() => {
    if (!isHome) return;

    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(navItems.map((item) => `#${item.id}`).join(", "))
    );

    if (elements.length === 0) return;

    let frame = 0;
    const updateActiveSection = () => {
      const readingLine = window.innerHeight * 0.35;
      let current = elements[0]?.id ?? "home";
      for (const element of elements) {
        if (element.getBoundingClientRect().top <= readingLine) current = element.id;
      }
      setActiveSection(current);
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateActiveSection);
    };
    updateActiveSection();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    const observer = new ResizeObserver(scheduleUpdate);
    elements.forEach((element) => observer.observe(element));
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      observer.disconnect();
    };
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
      data-scene-tone={overDarkScene ? "dark" : "light"}
      className={cn(
        "liquid-nav fixed top-0 inset-x-0 z-50",
        !isHome || showGlass || isOpen ? "liquid-nav-scrolled" : "liquid-nav-transparent"
      )}
    >
      <nav
        aria-label="Main navigation"
        className="container-shell flex h-16 sm:h-[72px] items-center justify-between gap-4"
      >
        <Link
          href="/"
          aria-label={`${businessConfig.name} home`}
          onClick={() => setIsOpen(false)}
          className="nav-brand inline-flex items-center gap-3 whitespace-nowrap shrink-0"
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
              className="text-current"
            />
            <path
              d="M6 15H22"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-current"
            />
            <path
              d="M8 22.5C10.5 21 13.5 21 16 22.5C18.5 24 21 24 22.5 22.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="text-current"
            />
          </svg>
          <span translate="no" className="font-display text-base sm:text-lg font-semibold tracking-tight">
            {businessConfig.name}
          </span>
        </Link>

        <div className="hidden lg:flex items-center xl:gap-1">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setActiveSection(item.id)}
                aria-current={active ? "location" : undefined}
                className="nav-section-link whitespace-nowrap px-2 py-2 text-sm font-medium xl:px-3"
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/contact"
            className="btn-primary hidden sm:inline-flex min-h-11 px-4 text-sm"
          >
            Contact us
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
          "liquid-nav-drawer lg:hidden px-4 pb-5 pt-2 transition-[opacity,transform,visibility] duration-200 ease-out",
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
                onClick={() => {
                  setActiveSection(item.id);
                  setIsOpen(false);
                }}
                aria-current={active ? "location" : undefined}
                className="nav-section-link self-start px-4 py-3 text-base font-medium"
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
              Contact us
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
