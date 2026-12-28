import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppUrl, businessConfig } from "@/data/business";
import { getCategorySlug, productCategories } from "@/data/products";
import { services } from "@/data/services";
import BrandLogo from "@/components/ui/BrandLogo";

export default function Footer() {
  const whatsappHref = buildWhatsAppUrl();
  const socialEntries = [
    {
      key: "facebook",
      label: "Facebook",
      href: businessConfig.socialLinks.facebook,
    },
    {
      key: "instagram",
      label: "Instagram",
      href: businessConfig.socialLinks.instagram,
    },
    {
      key: "twitter",
      label: "Twitter / X",
      href: businessConfig.socialLinks.twitter,
    },
    {
      key: "linkedin",
      label: "LinkedIn",
      href: businessConfig.socialLinks.linkedin,
    },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="site-footer relative z-20 bg-ink text-plate pt-14 pb-10">
      <div className="container-shell">
        <div data-reveal className="mb-10 flex flex-col gap-5 border-b border-ink-2 pb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="section-title text-plate">
              Plan your cooling project.
            </h2>
            <p className="mt-3 max-w-lg text-paper-3">
              Talk to our Ankleshwar or Bharuch team about the right system and
              installation for your space.
            </p>
          </div>
          <Link href="/contact" className="btn-primary self-start sm:self-end">
            Contact us
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 pb-12 border-b border-ink-2">
          <div className="lg:col-span-4 space-y-4">
            <Link
              href="/"
              aria-label={`${businessConfig.name} home`}
              translate="no"
              className="inline-block rounded-control"
            >
              <BrandLogo className="w-[240px] max-w-full" />
            </Link>
            <p className="text-sm font-medium text-accent">
              Serving Gujarat since {businessConfig.establishedYear}
            </p>
            <p className="text-sm text-paper-3 max-w-sm leading-relaxed">
              Complete air conditioning solutions serving Ankleshwar, Bharuch,
              and the wider Gujarat industrial belt. AC Sales, Installation,
              Repairing &amp; AMC across 12 leading brands.
            </p>
            {whatsappHref && (
              <div className="pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-control border border-ink-2 px-3.5 py-2 text-xs font-medium text-plate hover:border-accent hover:text-accent transition-colors duration-150"
                >
                  <MessageCircle
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                  />
                  <span>WhatsApp enquiry</span>
                </a>
              </div>
            )}
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-4 pt-1 text-sm text-paper-3">
                {socialEntries.map((item) => (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-plate transition-colors duration-150"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-medium text-paper-3 mb-4">Company</h3>
            <ul className="space-y-2.5 text-sm text-plate">
              <li>
                <Link
                  href="/"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="hover:text-accent transition-colors duration-150"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Services
                </Link>
              </li>
              <li>
                <Link
                  href="/products"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Products
                </Link>
              </li>
              <li>
                <Link
                  href="/#brands"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Brands
                </Link>
              </li>
              <li>
                <Link
                  href="/#clients"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Clients
                </Link>
              </li>
              <li>
                <Link
                  href="/#why-choose-us"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Why Choose Us
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-accent transition-colors duration-150"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-medium text-paper-3 mb-4">
              AC categories
            </h3>
            <ul className="space-y-2.5 text-sm text-plate">
              {productCategories.map((category) => (
                <li key={category}>
                  <Link
                    href={`/products/category/${getCategorySlug(category)}`}
                    className="hover:text-accent transition-colors duration-150"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
            {services.length > 0 && (
              <div className="mt-6 pt-4 border-t border-ink-2">
                <h4 className="text-xs font-medium text-paper-3 mb-2.5">
                  Our services
                </h4>
                <ul className="space-y-2 text-xs text-plate">
                  {services.map((service) => (
                    <li key={service.id}>
                      <Link
                        href={`/services#${service.slug}`}
                        className="hover:text-accent transition-colors duration-150"
                      >
                        {service.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-5 text-sm text-paper-3">
            <h3 className="text-sm font-medium text-paper-3 mb-4">Branches</h3>

            {businessConfig.branches.map((branch) => (
              <div
                key={branch.id}
                className="space-y-2 pb-4 border-b border-ink-2 last:border-b-0 last:pb-0"
              >
                <p className="text-xs font-medium text-accent">{branch.name}</p>
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="h-4 w-4 shrink-0 mt-0.5 text-accent"
                    strokeWidth={1.5}
                  />
                  <span className="leading-relaxed">
                    {branch.streetAddress}, {branch.city} - {branch.postalCode}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  <a
                    href={branch.phoneHref}
                    className="inline-flex items-center gap-2 text-plate hover:text-accent transition-colors duration-150"
                  >
                    <Phone
                      className="h-3.5 w-3.5 text-accent"
                      strokeWidth={1.5}
                    />
                    <span>{branch.phoneDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${branch.email}`}
                    className="inline-flex items-center gap-2 text-paper-3 hover:text-accent transition-colors duration-150"
                  >
                    <Mail
                      className="h-3.5 w-3.5 text-accent"
                      strokeWidth={1.5}
                    />
                    <span>{branch.email}</span>
                  </a>
                </div>
                <a
                  href={branch.servicePhone.href}
                  className="inline-flex items-center gap-2 text-plate hover:text-accent transition-colors duration-150"
                >
                  <Phone
                    className="h-3.5 w-3.5 text-accent"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>Service: {branch.servicePhone.display}</span>
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-xs text-paper-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-5">
            <p>
              © {new Date().getFullYear()} {businessConfig.name} ·{" "}
              <a
                href={businessConfig.siteUrl}
                className="hover:text-plate transition-colors duration-150"
              >
                www.gautamaircondition.in
              </a>
            </p>
            <p className="md:border-l md:border-rule/30 md:pl-5">
              Developed by <span className="font-medium text-[#bceaff]">ZeroidTech</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/privacy-policy"
              className="hover:text-plate transition-colors duration-150"
            >
              Privacy policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-plate transition-colors duration-150"
            >
              Terms and conditions
            </Link>
            <Link
              href="/sitemap.xml"
              className="hover:text-plate transition-colors duration-150"
            >
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
