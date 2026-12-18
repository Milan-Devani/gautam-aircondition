"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { businessConfig } from "@/data/business";
import BrandLogo from "@/components/ui/BrandLogo";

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
  const [activeSection, setActiveSection] = useState("home");
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const showroom = isHome ? document.getElementById("home") : null;
    const stage = showroom?.querySelector<HTMLElement>("[data-showroom-stage]");
    let end = 0;
    const handleScroll = () => {
      setShowGlass(window.scrollY >= end);
    };
    // Switch where the About anchor comes to rest below the fixed header.
    const measure = () => {
      if (showroom && stage) {
        const anchorOffset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        end = showroom.offsetHeight - anchorOffset - 1;
      }
      handleScroll();
    };
    measure();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    if (showroom) observer.observe(showroom);
    if (stage) observer.observe(stage);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", measure);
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
    let sectionTops: number[] = [];
    const measure = () => {
      sectionTops = elements.map(el => el.getBoundingClientRect().top + window.scrollY);
      scheduleUpdate();
    };
    const updateActiveSection = () => {
      const readingLine = window.scrollY + window.innerHeight * 0.35;
      let current = elements[0]?.id ?? "home";
      elements.forEach((element, i) => {
        if (sectionTops[i] <= readingLine) current = element.id;
      });
      setActiveSection(current);
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(updateActiveSection);
    };
    measure();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    elements.forEach((element) => observer.observe(element));
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", measure);
      observer.disconnect();
    };
  }, [isHome]);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;

    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setIsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        menuButton.current?.focus();
      }
    };
    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const isItemActive = (item: NavItem) => {
    if (isHome) return activeSection === item.id;
    return pathname === `/${item.id}` || pathname.startsWith(`/${item.id}/`);
  };

  return (
    <header
      className={cn(
        "liquid-nav fixed inset-x-0 z-50",
        !isHome || showGlass || isOpen ? "liquid-nav-scrolled" : "liquid-nav-transparent"
      )}
    >
      <nav
        aria-label="Main navigation"
        className="liquid-nav-row flex items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]"
      >
        <Link
          href="/"
          aria-label={`${businessConfig.name} home`}
          onClick={() => setIsOpen(false)}
          className="nav-brand inline-flex shrink-0 justify-self-start rounded-control"
        >
          <BrandLogo priority className="w-24 sm:w-[104px]" />
        </Link>

        <div className="hidden items-center lg:flex">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setActiveSection(item.id)}
                aria-current={active ? "location" : undefined}
                className="nav-section-link whitespace-nowrap px-2.5 py-2 text-sm font-medium xl:px-3.5"
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center justify-self-end gap-3">
          <Link
            href="/contact"
            onClick={() => setIsOpen(false)}
            className="btn-primary nav-contact hidden min-h-11 px-4 text-sm sm:inline-flex"
          >
            Contact us
          </Link>

          <button
            ref={menuButton}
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

      <nav
        id="mobile-nav-drawer"
        aria-label="Mobile navigation"
        hidden={!isOpen}
        className="liquid-nav-drawer px-4 pb-5 pt-2 lg:hidden"
      >
        <div className="flex flex-col gap-1">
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
      </nav>
    </header>
  );
}
