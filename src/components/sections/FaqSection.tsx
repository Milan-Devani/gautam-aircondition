import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";

interface FaqItem {
  question: string;
  answer: string;
}

const sizingFaqs: FaqItem[] = [
  {
    question: "How do I estimate tonnage before visiting the showroom?",
    answer:
      "Showroom sizing usually begins with floor area, ceiling height, top-floor sun exposure, and occupancy. Share your approximate room length and width in our enquiry form so we can recommend suitable 1 Ton, 1.5 Ton, or 2 Ton options.",
  },
  {
    question: "When should I choose an Inverter Split AC over a Window AC?",
    answer:
      "Split inverter units keep the compressor outdoors for quieter indoor bedrooms and adjust speed continuously during long hours of use. Window ACs fit compact rooms or cabins where a self-contained opening already exists.",
  },
  {
    question: "Do you supply commercial systems like Cassette and Tower ACs?",
    answer:
      "Yes. Alongside residential Split, Window, and Inverter ACs, we guide offices, clinics, and retail spaces on Cassette and Tower configurations. Contact the showroom with your site layout to confirm stocked models.",
  },
  {
    question: "How do I check current showroom pricing, stock, and installation?",
    answer:
      "Model availability, manufacturer offers, piping scope, and installation timelines vary by capacity and location. Send a quick request through our Contact section to confirm verified details directly with Gautam Aircondition.",
  },
];

export default function FaqSection() {
  return (
    <section
      id="faq"
      className="border-t border-rule bg-paper-2 py-20 lg:py-24"
    >
      <div className="container-shell">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4">
            <SectionHeading
              align="left"
              title="Sizing and buying questions."
              description="Practical answers for choosing an air conditioner category before confirming models with our team."
            />
            <div className="mt-6">
              <Link href="/contact" className="btn-secondary">
                <span>Ask a showroom question</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="divide-y divide-rule border-y border-rule">
              {sizingFaqs.map((item) => (
                <details key={item.question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base sm:text-lg font-medium text-ink">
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
