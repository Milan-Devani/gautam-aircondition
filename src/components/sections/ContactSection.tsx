"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  buildWhatsAppUrl,
  businessConfig,
  hasVerifiedAddress,
  hasVerifiedPhone,
  hasVerifiedWhatsApp,
} from "@/data/business";
import { productCategories } from "@/data/products";
import { services } from "@/data/services";
import { offers } from "@/data/offers";

interface FormState {
  name: string;
  phone: string;
  email: string;
  interest: string;
  message: string;
  companyWebsite: string; // Honeypot field for spam protection
}

const initialFormState: FormState = {
  name: "",
  phone: "",
  email: "",
  interest: "",
  message: "",
  companyWebsite: "",
};

export default function ContactSection({
  defaultInterest = "",
}: {
  defaultInterest?: string;
}) {
  const [form, setForm] = useState<FormState>({
    ...initialFormState,
    interest: defaultInterest,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const whatsappDirectUrl = buildWhatsAppUrl(
    form.interest
      ? `Hello Gautam Aircondition, I am interested in ${form.interest}.${form.message ? ` Details: ${form.message}` : ""}`
      : "Hello Gautam Aircondition, I would like to enquire about your AC products and services."
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (form.name.trim().length < 2) {
      setErrorMessage("Please enter your full name (at least 2 characters).");
      return;
    }

    if (!/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) {
      setErrorMessage("Please enter a valid contact phone number.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!form.interest) {
      setErrorMessage("Please choose a product category or service.");
      return;
    }

    if (form.message.trim().length < 8) {
      setErrorMessage("Please share a brief message (at least 8 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(
          data?.error || "Unable to submit your enquiry right now. Please try again."
        );
      } else {
        setSuccessMessage(
          data?.message ||
            "Thank you! Your enquiry has been received by Gautam Aircondition."
        );
        setForm(initialFormState);
      }
    } catch {
      setErrorMessage("Network error while sending enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="relative py-24 lg:py-32 bg-gradient-to-b from-white via-ice-blue/40 to-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Get In Touch"
          title="Let's Make Your Space More Comfortable."
          description="Send an enquiry to confirm current product availability, pricing, or business details."
          className="mb-14"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Showroom Information Panel */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl border border-soft-silver bg-white p-7 shadow-sm space-y-6">
              <div className="flex items-start gap-4">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-deep-navy">
                    Showroom Address
                  </h3>
                  {hasVerifiedAddress() ? (
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {businessConfig.contact.streetAddress}
                      <br />
                      {businessConfig.contact.city}
                      {businessConfig.contact.state
                        ? `, ${businessConfig.contact.state}`
                        : ""}
                      {businessConfig.contact.postalCode
                        ? ` ${businessConfig.contact.postalCode}`
                        : ""}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      Showroom location details are not available yet.
                    </p>
                  )}
                  {businessConfig.googleMapsUrl && (
                    <a
                      href={businessConfig.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-electric-blue hover:underline"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-deep-navy">
                    Phone &amp; WhatsApp
                  </h3>
                  {hasVerifiedPhone() ? (
                    <a
                      href={businessConfig.contact.phoneHref}
                      className="mt-1 block text-sm font-medium text-slate-700 hover:text-electric-blue transition-colors"
                    >
                      {businessConfig.contact.phoneDisplay}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      Phone number is not available yet.
                    </p>
                  )}

                  {hasVerifiedWhatsApp() && whatsappDirectUrl && (
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-2 rounded-full bg-[#25D366]/15 px-4 py-1.5 text-xs font-semibold text-[#128C7E] hover:bg-[#25D366] hover:text-white transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-deep-navy">Email</h3>
                  {businessConfig.contact.email ? (
                    <a
                      href={`mailto:${businessConfig.contact.email}`}
                      className="mt-1 block text-sm text-slate-700 hover:text-electric-blue transition-colors"
                    >
                      {businessConfig.contact.email}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      Email address is not available yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ice-blue text-deep-navy">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-deep-navy">
                    Business Hours
                  </h3>
                  {businessConfig.hours.length > 0 ? (
                    <ul className="mt-1 space-y-1 text-sm text-slate-600">
                      {businessConfig.hours.map((entry) => (
                        <li key={entry.days}>
                          <span className="font-medium text-deep-navy">
                            {entry.days}:
                          </span>{" "}
                          {entry.hours}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">
                      Business hours have not been provided yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-[2rem] border border-soft-silver bg-white p-7 sm:p-10 shadow-glass">
              <h3 className="text-2xl font-bold text-deep-navy mb-2">
                Send an Enquiry
              </h3>
              <p className="text-sm text-slate-600 mb-7">
                Tell us about your room size, preferred AC category, or service request.
              </p>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Honeypot anti-spam field (hidden from genuine users) */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="companyWebsite">Company Website</label>
                  <input
                    type="text"
                    id="companyWebsite"
                    name="companyWebsite"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.companyWebsite}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        companyWebsite: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-sm font-semibold text-deep-navy mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      placeholder="Your full name"
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full rounded-xl border border-soft-silver bg-white px-4 py-3 text-sm text-dark-text transition-colors focus:border-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-blue/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-semibold text-deep-navy mb-1.5"
                    >
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="Your phone number"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="w-full rounded-xl border border-soft-silver bg-white px-4 py-3 text-sm text-dark-text transition-colors focus:border-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-blue/25"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-semibold text-deep-navy mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full rounded-xl border border-soft-silver bg-white px-4 py-3 text-sm text-dark-text transition-colors focus:border-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-blue/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-interest"
                      className="block text-sm font-semibold text-deep-navy mb-1.5"
                    >
                      Product or Service
                    </label>
                    <select
                      id="contact-interest"
                      name="interest"
                      required
                      value={form.interest}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, interest: e.target.value }))
                      }
                      className="w-full rounded-xl border border-soft-silver bg-white px-4 py-3 text-sm text-dark-text transition-colors focus:border-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-blue/25"
                    >
                      <option value="">Select product or service</option>
                      {defaultInterest &&
                        !(productCategories as string[]).includes(defaultInterest) &&
                        !services.some((s) => s.title === defaultInterest) &&
                        !offers.some((o) => o.enquiryTopic === defaultInterest) && (
                          <option value={defaultInterest}>{defaultInterest}</option>
                        )}
                      <optgroup label="AC Categories">
                        {productCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="AC Services">
                        {services.map((svc) => (
                          <option key={svc.id} value={svc.title}>
                            {svc.title}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Showroom Offers & Packages">
                        {offers.map((offer) => (
                          <option key={offer.id} value={offer.enquiryTopic}>
                            {offer.enquiryTopic}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-semibold text-deep-navy mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    placeholder="Share room dimensions, preferred brand, or service details..."
                    value={form.message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    className="w-full rounded-xl border border-soft-silver bg-white px-4 py-3 text-sm text-dark-text transition-colors focus:border-electric-blue focus:outline-none focus:ring-2 focus:ring-electric-blue/25"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successMessage}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="button-feedback inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-deep-navy px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#0d2d57] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>{submitting ? "Sending Enquiry..." : "Submit Enquiry"}</span>
                  </button>

                  {whatsappDirectUrl && (
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-deep-navy/20 bg-ice-blue/50 px-6 py-3.5 text-sm font-semibold text-deep-navy hover:bg-electric-blue transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Send via WhatsApp</span>
                    </a>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
