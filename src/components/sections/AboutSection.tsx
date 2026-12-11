import Image from "next/image";
import { ArrowRight } from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import ActionButton from "@/components/ui/ActionButton";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import { businessConfig } from "@/data/business";

const showroomFacts = [
  {
    label: "Coverage",
    value: "Ankleshwar, Bharuch & the wider Gujarat industrial belt",
  },
  {
    label: "Services",
    value: "AC Sales, Installation, Repairing & Annual Maintenance Contracts (AMC)",
  },
  {
    label: "Systems",
    value:
      "Split, 1-Way & 4-Way Cassette, Concealed, Ductable, Package, VRV / VRF, AHU & Chillers",
  },
];

export default function AboutSection() {
  return (
    <section id="about" tabIndex={-1} className="bg-paper py-20 lg:py-28">
      <div className="container-shell">
        <SectionHeading
          align="center"
          title="Cooling built around your space."
          description="Air conditioner sales, installation, repair and maintenance in Ankleshwar and Bharuch."
          className="about-lead"
        />

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <ActionButton href="/products" variant="primary">
            <span>Explore AC systems</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          </ActionButton>
          <ActionButton href="/about" variant="secondary">
            <span>Company profile</span>
          </ActionButton>
        </div>

        <figure className="about-panorama relative mt-10 w-full overflow-hidden rounded-panel bg-paper-2 lg:mt-14">
          <Image
            src="/images/showroom/cinematic-reception.webp"
            alt="Showroom visualization with the Gautam reception desk, seating, and air conditioner displays"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1320px) 95vw, 1240px"
            className="object-cover"
          />
          <figcaption className="showroom-caption">Gautam showroom visualization</figcaption>
        </figure>

        {/* Key Company Metrics */}
        <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-panel border border-rule bg-rule gap-px lg:grid-cols-4">
          {businessConfig.stats.map((stat, idx) => (
            <div
              key={stat.label}
              className="bg-plate p-5 sm:p-8"
            >
              <p className="stat-value text-3xl sm:text-5xl font-semibold text-ink tabular-nums">
                <AnimatedCounter value={stat.value} delay={idx * 0.08} />
              </p>
              <div className="mt-3">
                <p className="text-base font-medium text-ink">
                  {stat.aboutLabel}
                </p>
                <p className="mt-1 text-xs text-muted">{stat.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-2 lg:gap-16">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight text-ink">About Gautam Air Condition</h3>
            {businessConfig.aboutSummary.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-ink-2 leading-relaxed">{paragraph}</p>
            ))}
          </div>
          <dl className="divide-y divide-rule border-y border-rule">
            {showroomFacts.map((item) => (
              <div key={item.label} className="grid gap-1 py-4 sm:grid-cols-3">
                <dt className="font-medium text-ink">{item.label}</dt>
                <dd className="text-ink-2 sm:col-span-2">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Sectors We Serve */}
        <div className="mt-12 pt-12 border-t border-rule">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
            <div>
              <h3 className="text-2xl font-medium tracking-tight text-ink">
                Sectors we serve
              </h3>
              <p className="mt-1 text-sm text-ink-2">
                Tailored climate engineering across commercial, industrial,
                residential, and centralised ducted spaces.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {businessConfig.sectors.map((sector) => (
              <div key={sector.id} className="border-t border-rule pt-5">
                <h4 className="text-lg font-medium text-ink">{sector.title}</h4>
                <p className="mt-2 text-sm text-ink-2 leading-relaxed">
                  {sector.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Vision & Mission */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="surface-card p-7 bg-ink text-plate border-ink-2">
            <p className="text-sm font-medium text-[var(--color-on-dark)] mb-2">Vision</p>
            <p className="text-sm sm:text-base text-paper-2 leading-relaxed">
              {businessConfig.vision}
            </p>
          </div>
          <div className="surface-card p-7">
            <p className="text-xs font-medium text-accent mb-2">Mission</p>
            <p className="text-sm sm:text-base text-ink-2 leading-relaxed">
              {businessConfig.mission}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
