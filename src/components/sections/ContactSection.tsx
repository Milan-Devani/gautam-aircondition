"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  LoaderCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import EnquiryBranchPicker from "@/components/ui/EnquiryBranchPicker";
import SelectField, { type SelectOption } from "@/components/ui/SelectField";
import { getEnquiryBranch, type BranchSelection } from "@/lib/branch-routing";
import {
  buildWhatsAppUrl,
  businessConfig,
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

const contactEndpoint = process.env.NEXT_PUBLIC_STATIC_SITE === "1"
  ? process.env.NEXT_PUBLIC_CONTACT_ENDPOINT : "/api/contact";

const showroomEnquiryFallbackTopics = [
  "Ankleshwar Branch Enquiry",
  "Bharuch Branch Enquiry",
  "Commercial / Industrial Project Quote",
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
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [branchSelection, setBranchSelection] = useState<BranchSelection | null>(null);
  const selectedBranch = getEnquiryBranch(branchSelection?.branchId);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_STATIC_SITE !== "1" || !/^\/contact\/?$/.test(location.pathname)) return;
    const query = new URLSearchParams(location.search);
    const interest = query.get("topic") || query.get("service");
    if (interest) setForm(previous => ({ ...previous, interest }));
  }, []);
  const handleBranchChange = useCallback((selection: BranchSelection) => {
    setBranchSelection(selection);
    setSuccessMessage(null);
    setErrorMessage(null);
    setEmailMessage(null);
  }, []);

  const whatsappDirectUrl = buildWhatsAppUrl(
    [
      `Hello ${businessConfig.name}, I would like to enquire about your AC products and services.`,
      selectedBranch && `Branch: ${selectedBranch.name}`,
      form.name.trim() && `Name: ${form.name.trim()}`,
      form.phone.trim() && `Phone: ${form.phone.trim()}`,
      form.email.trim() && `Email: ${form.email.trim()}`,
      form.interest && `Interested in: ${form.interest}`,
      form.message.trim() && `Message: ${form.message.trim()}`,
    ].filter(Boolean).join("\n"),
    selectedBranch?.whatsappNumber
  );

  const interestOptions: SelectOption[] = [
    ...services.map((service) => ({ value: service.title, label: service.title, group: "AC services" })),
    ...productCategories.map((category) => ({ value: category, label: category, group: "AC systems & categories" })),
    ...showroomEnquiryFallbackTopics.map((topic) => ({ value: topic, label: topic, group: "Branch & project enquiries" })),
    ...offers.map((offer) => ({ value: offer.enquiryTopic, label: offer.enquiryTopic, group: "Showroom offers" })),
  ];
  const suggestedInterest = defaultInterest || form.interest;
  if (suggestedInterest && !interestOptions.some((option) => option.value === suggestedInterest)) {
    interestOptions.unshift({ value: suggestedInterest, label: suggestedInterest });
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || successMessage) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setEmailMessage(null);

    if (!branchSelection) {
      setErrorMessage("Please choose your enquiry branch or use Find nearest branch.");
      document.getElementById("enquiry-branch")?.focus();
      return;
    }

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

    if (form.companyWebsite.trim()) return;
    if (!selectedBranch || !whatsappDirectUrl) {
      setErrorMessage("Please select a branch with a valid WhatsApp number.");
      return;
    }

    // Open directly in the submit gesture so async email delivery cannot block it.
    // The visitor must press Send in WhatsApp; opening a draft is not delivery.
    window.open(whatsappDirectUrl, "_blank", "noopener,noreferrer");
    setSuccessMessage(`Your message for ${selectedBranch.name} is ready. Press Send in WhatsApp to complete your enquiry. If WhatsApp did not open, use Open WhatsApp below.`);

    if (!contactEndpoint) return;
    setSubmitting(true);
    setEmailMessage("Preparing an email copy for your selected branch…");
    try {
      const response = await fetch(contactEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, ...branchSelection, whatsappMode: "manual" }),
        signal: AbortSignal.timeout(20000),
      });

      const data = await response.json();

      if (!response.ok) {
        setEmailMessage("The email copy could not be sent. You can still send your enquiry in WhatsApp.");
      } else {
        setEmailMessage(
          data?.message || "Please finish sending your enquiry in WhatsApp."
        );
      }
    } catch {
      setEmailMessage("The email copy could not be confirmed. You can still send your enquiry in WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="border-t border-rule bg-paper-2 py-16 lg:py-24"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Showroom Branches Directory Column */}
          <div className="lg:col-span-5">
            <SectionHeading
              align="left"
              title="Talk to your local team."
              description="Contact the Ankleshwar or Bharuch branch for sales, installation, repairs, or an annual maintenance quote."
            />

            <div className="mt-8 divide-y divide-rule border-y border-rule">
              {businessConfig.branches.map((branch) => {
                const address = [branch.streetAddress, branch.city, branch.state, branch.postalCode].join(", ");
                const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
                const branchWhatsappUrl = buildWhatsAppUrl(
                  `Hello ${businessConfig.name} (${branch.name}), I would like to enquire about your AC products and services.`,
                  branch.whatsappNumber
                );

                return (
                  <div key={branch.id} className="py-5 space-y-2.5">
                    <h3 className="text-sm font-medium text-accent">
                      {branch.name}
                    </h3>

                    <div className="flex items-start gap-3">
                      <MapPin
                        className="h-4 w-4 shrink-0 mt-1 text-accent"
                        strokeWidth={1.5}
                      />
                      <p className="text-sm text-ink-2 leading-relaxed">
                        {branch.streetAddress}, {branch.city} -{" "}
                        {branch.postalCode}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pl-7 text-sm">
                      <a
                        href={branch.phoneHref}
                        className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent transition-colors duration-150"
                      >
                        <Phone
                          className="h-3.5 w-3.5 text-accent"
                          strokeWidth={1.5}
                        />
                        <span>{branch.phoneDisplay}</span>
                      </a>

                      <a
                        href={`mailto:${branch.email}`}
                        className="inline-flex items-center gap-1.5 text-ink-2 hover:text-accent transition-colors duration-150"
                      >
                        <Mail
                          className="h-3.5 w-3.5 text-accent"
                          strokeWidth={1.5}
                        />
                        <span>{branch.email}</span>
                      </a>
                    </div>

                    <div className="pl-7 text-sm">
                      <a
                        href={branch.servicePhone.href}
                        className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent transition-colors duration-150"
                      >
                        <Phone
                          className="h-3.5 w-3.5 text-accent"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <span>Service: {branch.servicePhone.display}</span>
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 pl-7 pt-0.5">
                      <a
                        href={directions}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Directions to {branch.city}
                      </a>
                      {branchWhatsappUrl && (
                        <a
                          href={branchWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            strokeWidth={1.5}
                          />
                          <span>WhatsApp {branch.city} branch</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="flex items-start gap-3 py-4">
                <Globe
                  className="h-4 w-4 shrink-0 mt-1 text-accent"
                  strokeWidth={1.5}
                />
                <div>
                  <h3 className="text-sm font-medium text-ink">Website</h3>
                  <a
                    href={businessConfig.siteUrl}
                    className="mt-1 block text-sm text-ink-2 hover:text-accent transition-colors duration-150"
                  >
                    www.gautamaircondition.in
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Enquiry Form Column */}
          <div className="lg:col-span-7">
            <div id="enquiry-form" data-reveal className="airflow-surface rounded-panel border border-rule bg-plate p-5 sm:p-8 lg:p-10">
              <h3 className="text-2xl font-medium text-ink mb-2">
                Send an enquiry
              </h3>
              <p className="text-sm text-ink-2 mb-7">
                Specify your preferred AC system, service (Sales, Installation,
                Repairing, AMC), or location in Ankleshwar &amp; Bharuch.
              </p>

              <form
                onSubmit={handleSubmit}
                onChange={() => {
                  setSuccessMessage(null);
                  setErrorMessage(null);
                  setEmailMessage(null);
                }}
                noValidate
                className="space-y-5"
              >
                <EnquiryBranchPicker value={branchSelection} onChange={handleBranchChange} disabled={submitting} />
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

                <fieldset disabled={submitting} className="space-y-5 min-w-0 border-0 p-0 m-0">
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
                      maxLength={120}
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
                      maxLength={20}
                      placeholder="+91 98XXX XXXXX"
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
                      maxLength={254}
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
                      Product or service
                    </label>
                    <SelectField
                      id="contact-interest"
                      name="interest"
                      required
                      disabled={submitting}
                      value={form.interest}
                      placeholder="Select category or service"
                      options={interestOptions}
                      onValueChange={(interest) => {
                        setForm((prev) => ({ ...prev, interest }));
                        setSuccessMessage(null);
                        setErrorMessage(null);
                        setEmailMessage(null);
                      }}
                    />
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
                    maxLength={2000}
                    required
                    placeholder="Share your space size, preferred brand or TR capacity, and city (Ankleshwar / Bharuch / Gujarat)"
                    value={form.message}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    className="input-control min-h-[120px] resize-y"
                  />
                </div>

                </fieldset>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-control border border-danger bg-danger-bg px-4 py-3 text-sm text-danger"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {successMessage && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-control border border-success bg-success-bg px-4 py-3 text-sm text-success"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <span>{successMessage}</span>
                  </div>
                )}

                {successMessage && selectedBranch && !contactEndpoint && (
                  <a className="inline-block underline text-accent"
                    href={`mailto:${selectedBranch.email}?subject=${encodeURIComponent(form.interest)}&body=${encodeURIComponent([form.name, form.phone, form.email, form.message].join("\n"))}`}>
                    Open an email draft for {selectedBranch.name}
                  </a>
                )}
                {emailMessage && (
                  <p role="status" className="flex items-start gap-2 text-sm text-ink-2">
                    {submitting && (
                      <LoaderCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 motion-safe:animate-spin" strokeWidth={1.5} />
                    )}
                    <span>{emailMessage}</span>
                  </p>
                )}
                <p className="text-sm text-ink-2">
                  Submit opens WhatsApp with your details filled in. Review the message and press Send in WhatsApp.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting || Boolean(successMessage)}
                    className="btn-primary flex-1"
                  >
                  <Send aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                    <span>{successMessage ? "WhatsApp message ready" : "Submit enquiry"}</span>
                  </button>

                  {successMessage && selectedBranch && hasVerifiedWhatsApp() && whatsappDirectUrl && (
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                      <span>Open WhatsApp</span>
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
