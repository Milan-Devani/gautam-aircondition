import Link from "next/link";
import {
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Snowflake,
  Twitter,
} from "lucide-react";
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
    { key: "facebook", label: "Facebook", href: businessConfig.socialLinks.facebook, Icon: Facebook },
    { key: "instagram", label: "Instagram", href: businessConfig.socialLinks.instagram, Icon: Instagram },
    { key: "twitter", label: "Twitter / X", href: businessConfig.socialLinks.twitter, Icon: Twitter },
    { key: "linkedin", label: "LinkedIn", href: businessConfig.socialLinks.linkedin, Icon: Linkedin },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="relative bg-deep-navy text-white pt-20 pb-10 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-72 w-[720px] rounded-full bg-electric-blue/12 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5 pb-14 border-b border-white/10">
          {/* Brand Summary */}
          <div className="lg:col-span-2 space-y-5">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-electric-blue border border-white/15">
                <Snowflake className="h-6 w-6" />
              </span>
              <div>
                <span className="block text-xl font-extrabold tracking-tight text-white">
                  {businessConfig.name}
                </span>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-electric-blue">
                  Premium Cooling Showroom
                </span>
              </div>
            </Link>

            <p className="text-sm text-ice-blue/75 max-w-sm leading-relaxed">
              An air-conditioning showroom and AC solutions provider. Contact Gautam Aircondition to confirm current products, services, and business details.
            </p>

            {socialEntries.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                {socialEntries.map(({ key, label, href, Icon }) => (
                  <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-ice-blue hover:bg-electric-blue hover:text-deep-navy transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-electric-blue mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm text-ice-blue/80">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">Services</Link></li>
              <li><Link href="/products" className="hover:text-white transition-colors">Products</Link></li>
              <li><Link href="/offers" className="hover:text-white transition-colors">Special Offers</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Product Categories & Services */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-electric-blue mb-4">
              AC Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-ice-blue/80 mb-6">
              {productCategories.map((category) => (
                <li key={category}>
                  <Link
                    href={`/products/category/${getCategorySlug(category)}`}
                    className="hover:text-white transition-colors"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services & Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-electric-blue mb-4">
              Services &amp; Showroom
            </h3>
            <ul className="space-y-2 text-xs text-ice-blue/75 mb-5">
              {services.slice(0, 5).map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/services#${service.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 text-xs text-ice-blue/80 border-t border-white/10 pt-4">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-electric-blue shrink-0 mt-0.5" />
                <span>
                  {hasVerifiedAddress()
                    ? `${businessConfig.contact.streetAddress}, ${businessConfig.contact.city}`
                    : "Showroom location details are not available yet."}
                </span>
              </div>
              {hasVerifiedPhone() && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-electric-blue shrink-0" />
                  <a
                    href={businessConfig.contact.phoneHref}
                    className="hover:text-white transition-colors"
                  >
                    {businessConfig.contact.phoneDisplay}
                  </a>
                </div>
              )}
              {businessConfig.contact.email && (
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-electric-blue shrink-0" />
                  <a
                    href={`mailto:${businessConfig.contact.email}`}
                    className="hover:text-white transition-colors"
                  >
                    {businessConfig.contact.email}
                  </a>
                </div>
              )}
              {whatsappHref && (
                <div className="pt-1">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-electric-blue/15 px-3 py-1.5 text-xs font-semibold text-electric-blue hover:bg-electric-blue hover:text-deep-navy transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp Showroom</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Legal & Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ice-blue/65">
          <p>
            © {new Date().getFullYear()} {businessConfig.name}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
