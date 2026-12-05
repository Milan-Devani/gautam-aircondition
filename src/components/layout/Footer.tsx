import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  buildWhatsAppUrl,
  businessConfig,
  hasVerifiedAddress,
  hasVerifiedPhone,
} from "@/data/business";
import { getCategorySlug, productCategories } from "@/data/products";
import { services } from "@/data/services";

export default function Footer() {
  const whatsappHref = buildWhatsAppUrl();
  const socialEntries = [
    { key: "facebook", label: "Facebook", href: businessConfig.socialLinks.facebook },
    { key: "instagram", label: "Instagram", href: businessConfig.socialLinks.instagram },
    { key: "twitter", label: "Twitter / X", href: businessConfig.socialLinks.twitter },
    { key: "linkedin", label: "LinkedIn", href: businessConfig.socialLinks.linkedin },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="relative z-20 bg-ink text-plate pt-16 pb-10">
      <div className="container-shell">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 pb-12 border-b border-ink-2">
          <div className="lg:col-span-5 space-y-4">
            <Link
              href="/"
              className="inline-block font-display text-2xl font-medium tracking-tight text-plate"
            >
              {businessConfig.name}
            </Link>
            <p className="text-sm text-paper-3 max-w-sm leading-relaxed">
              Residential and commercial air-conditioning showroom. Contact us directly to confirm stocked models, capacities, and installation schedules.
            </p>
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
            <h3 className="text-sm font-medium text-paper-3 mb-4">Showroom</h3>
            <ul className="space-y-2.5 text-sm text-plate">
              <li><Link href="/" className="hover:text-accent transition-colors duration-150">Home</Link></li>
              <li><Link href="/about" className="hover:text-accent transition-colors duration-150">About</Link></li>
              <li><Link href="/services" className="hover:text-accent transition-colors duration-150">Services</Link></li>
              <li><Link href="/products" className="hover:text-accent transition-colors duration-150">Products</Link></li>
              <li><Link href="/offers" className="hover:text-accent transition-colors duration-150">Offers</Link></li>
              <li><Link href="/contact" className="hover:text-accent transition-colors duration-150">Contact</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-medium text-paper-3 mb-4">AC categories</h3>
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
          </div>

          <div className="lg:col-span-3 space-y-3 text-sm text-paper-3">
            <h3 className="text-sm font-medium text-paper-3 mb-4">Contact</h3>

            {services.length > 0 && (
              <ul className="space-y-2 pb-3 border-b border-ink-2">
                {services.slice(0, 4).map((service) => (
                  <li key={service.id}>
                    <Link
                      href={`/services#${service.slug}`}
                      className="text-plate hover:text-accent transition-colors duration-150"
                    >
                      {service.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {hasVerifiedAddress() && (
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-accent" strokeWidth={1.5} />
                <span>
                  {businessConfig.contact.streetAddress}, {businessConfig.contact.city}
                </span>
              </div>
            )}

            {hasVerifiedPhone() && (
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                <a
                  href={businessConfig.contact.phoneHref}
                  className="text-plate hover:text-accent transition-colors duration-150"
                >
                  {businessConfig.contact.phoneDisplay}
                </a>
              </div>
            )}

            {businessConfig.contact.email && (
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                <a
                  href={`mailto:${businessConfig.contact.email}`}
                  className="text-plate hover:text-accent transition-colors duration-150"
                >
                  {businessConfig.contact.email}
                </a>
              </div>
            )}

            {whatsappHref ? (
              <div className="pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-control border border-ink-2 px-3.5 py-2 text-xs font-medium text-plate hover:border-accent hover:text-accent transition-colors duration-150"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span>WhatsApp showroom</span>
                </a>
              </div>
            ) : (
              <p className="text-paper-3 leading-relaxed">
                Send an online enquiry for showroom pricing, model availability, and service scheduling.
              </p>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-paper-3">
          <p>© {new Date().getFullYear()} {businessConfig.name}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-plate transition-colors duration-150">
              Privacy policy
            </Link>
            <Link href="/terms" className="hover:text-plate transition-colors duration-150">
              Terms and conditions
            </Link>
            <Link href="/sitemap.xml" className="hover:text-plate transition-colors duration-150">
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
