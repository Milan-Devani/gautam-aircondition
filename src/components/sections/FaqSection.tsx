import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { sizingFaqs } from "@/data/business";

export default function FaqSection() {
  return (
    <section
      id="faq"
      className="border-t border-rule bg-paper py-20 lg:py-24"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4">
            <SectionHeading
              align="left"
              title="Sizing, brands & service questions."
              description="Practical answers about capacities, commercial systems, and branch support across Ankleshwar and Bharuch."
            />
            <div className="mt-6">
              <Link href="/contact" className="btn-secondary">
                <span>Ask our technical team</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div data-reveal className="divide-y divide-rule border-y border-rule">
              {sizingFaqs.map((item) => (
                <details key={item.question} className="group py-5">
                  <summary className="airflow-summary flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base sm:text-lg font-medium text-ink">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
                      strokeWidth={1.5}
                    />
                  </summary>
                  <p className="mt-3 max-w-[65ch] text-sm sm:text-base text-ink-2 leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
