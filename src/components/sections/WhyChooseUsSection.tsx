"use client";

import SectionHeading from "@/components/ui/SectionHeading";
import HairlineACFigure from "@/components/ui/HairlineACFigure";
import { whyChooseUsBenefits } from "@/data/business";

export default function WhyChooseUsSection() {
  return (
    <section
      id="why-choose-us"
      className="border-t border-rule bg-paper py-20 lg:py-28"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 min-w-0 overflow-hidden rounded-panel border border-rule bg-paper-2">
            <HairlineACFigure />
          </div>

          <div className="lg:col-span-6 min-w-0">
            <SectionHeading
              align="left"
              title="Local support for the life of your AC."
              description="From selecting a system to routine maintenance, work with a team that knows local homes and commercial spaces."
            />

            <dl className="mt-8 divide-y divide-rule border-y border-rule">
              {whyChooseUsBenefits.map((benefit) => (
                <div
                  key={benefit.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 py-3.5 text-sm"
                >
                  <dt className="sm:col-span-5 font-semibold text-ink">{benefit.title}</dt>
                  <dd className="sm:col-span-7 text-ink-2">
                    {benefit.description}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
