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
  companyWebsite: string;
}

const initialFormState: FormState = {
  name: "",
  phone: "",
  email: "",
  interest: "",
  message: "",
  companyWebsite: "",
};

const showroomEnquiryFallbackTopics = [
  "Product Availability",
  "Current Offers",
  "Service Availability",
  "Room Sizing Consultation",
];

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
      setErrorMessage("Please choose a product category or enquiry topic.");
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
          data?.error ||
            "Unable to submit your enquiry right now. Please try again."
        );
      } else {
        setSuccessMessage(
          data?.message ||
            "Your enquiry has been received by Gautam Aircondition."
        );
        setForm(initialFormState);
      }
    } catch {
      setErrorMessage("Network error while sending enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const hasAnyVerifiedDirectContact =
    hasVerifiedAddress() ||
    hasVerifiedPhone() ||
    Boolean(businessConfig.contact.email) ||
    businessConfig.hours.length > 0 ||
    hasVerifiedWhatsApp();

  return (
    <section
      id="contact"
      className="border-t border-rule bg-paper py-20 lg:py-28"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Showroom Directory Column */}
          <div className="lg:col-span-5">
            <SectionHeading
              align="left"
              title="Ask the showroom directly."
              description="Share your room size, AC category, or service question and our team will follow up with exact availability and pricing."
            />

            <div className="mt-8 divide-y divide-rule border-y border-rule">
              {hasVerifiedAddress() && (
                <div className="flex items-start gap-3.5 py-4">
                  <MapPin
                    className="h-4 w-4 shrink-0 mt-1 text-accent"
                    strokeWidth={1.5}
                  />
                  <div>
                    <h3 className="text-sm font-medium text-ink">
                      Showroom address
                    </h3>
                    <p className="mt-1 text-sm text-ink-2 leading-relaxed">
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
                    {businessConfig.googleMapsUrl && (
                      <a
                        href={businessConfig.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {(hasVerifiedPhone() || hasVerifiedWhatsApp()) && (
                <div className="flex items-start gap-3.5 py-4">
                  <Phone
                    className="h-4 w-4 shrink-0 mt-1 text-accent"
                    strokeWidth={1.5}
                  />
                  <div>
                    <h3 className="text-sm font-medium text-ink">
                      Phone and WhatsApp
                    </h3>
                    {hasVerifiedPhone() && (
                      <a
                        href={businessConfig.contact.phoneHref}
                        className="mt-1 block text-sm text-ink-2 hover:text-accent transition-colors duration-150"
                      >
                        {businessConfig.contact.phoneDisplay}
                      </a>
                    )}
                    {hasVerifiedWhatsApp() && whatsappDirectUrl && (
                      <a
                        href={whatsappDirectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              )}

              {businessConfig.contact.email && (
                <div className="flex items-start gap-3.5 py-4">
                  <Mail
                    className="h-4 w-4 shrink-0 mt-1 text-accent"
                    strokeWidth={1.5}
                  />
                  <div>
                    <h3 className="text-sm font-medium text-ink">Email</h3>
                    <a
                      href={`mailto:${businessConfig.contact.email}`}
                      className="mt-1 block text-sm text-ink-2 hover:text-accent transition-colors duration-150"
                    >
                      {businessConfig.contact.email}
                    </a>
                  </div>
                </div>
              )}

              {businessConfig.hours.length > 0 && (
                <div className="flex items-start gap-3.5 py-4">
                  <Clock
                    className="h-4 w-4 shrink-0 mt-1 text-accent"
                    strokeWidth={1.5}
                  />
                  <div>
                    <h3 className="text-sm font-medium text-ink">
                      Showroom hours
                    </h3>
                    <ul className="mt-1 space-y-1 text-sm text-ink-2">
                      {businessConfig.hours.map((entry) => (
                        <li key={entry.days}>
                          <span className="font-medium text-ink">
                            {entry.days}:
                          </span>{" "}
                          {entry.hours}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {!hasAnyVerifiedDirectContact && (
                <div className="py-5 text-sm text-ink-2 space-y-2">
                  <p className="font-medium text-ink">Direct showroom response</p>
                  <p>
                    Use the enquiry form to request stocked AC models, room-size recommendations, showroom pricing, or service availability.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Enquiry Form Column */}
          <div className="lg:col-span-7">
            <div className="surface-card p-6 sm:p-8 lg:p-10">
              <h3 className="text-2xl font-medium text-ink mb-2">
                Send an enquiry
              </h3>
              <p className="text-sm text-ink-2 mb-7">
                Specify your preferred AC category, room requirements, or service request.
              </p>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Full name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Your name"
                      value={form.name}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="input-control"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Phone number
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      placeholder="Contact number"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      className="input-control"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="input-control"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-interest"
                      className="block text-sm font-medium text-ink mb-1.5"
                    >
                      Product or topic
                    </label>
                    <select
                      id="contact-interest"
                      name="interest"
                      required
                      value={form.interest}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          interest: e.target.value,
                        }))
                      }
                      className="input-control"
                    >
                      <option value="">Select category or topic</option>
                      {defaultInterest &&
                        !(productCategories as string[]).includes(
                          defaultInterest
                        ) &&
                        !services.some((s) => s.title === defaultInterest) &&
                        !offers.some(
                          (o) => o.enquiryTopic === defaultInterest
                        ) &&
                        !showroomEnquiryFallbackTopics.includes(
                          defaultInterest
                        ) && (
                          <option value={defaultInterest}>
                            {defaultInterest}
                          </option>
                        )}
                      <optgroup label="AC Categories">
                        {productCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Showroom Enquiries">
                        {showroomEnquiryFallbackTopics.map((topic) => (
                          <option key={topic} value={topic}>
                            {topic}
                          </option>
                        ))}
                      </optgroup>
                      {services.length > 0 && (
                        <optgroup label="AC Services">
                          {services.map((svc) => (
                            <option key={svc.id} value={svc.title}>
                              {svc.title}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {offers.length > 0 && (
                        <optgroup label="Showroom Offers">
                          {offers.map((offer) => (
                            <option key={offer.id} value={offer.enquiryTopic}>
                              {offer.enquiryTopic}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-ink mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    placeholder="Share room dimensions, preferred category, or service details"
                    value={form.message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    className="input-control min-h-[120px] resize-y"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-control border border-danger bg-danger-bg px-4 py-3 text-sm text-danger"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-control border border-success bg-success-bg px-4 py-3 text-sm text-success"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{successMessage}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary flex-1"
                  >
                    <Send className="h-4 w-4" strokeWidth={1.5} />
                    <span>{submitting ? "Sending..." : "Submit enquiry"}</span>
                  </button>

                  {whatsappDirectUrl && (
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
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
