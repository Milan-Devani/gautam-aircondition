import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  theme?: "light" | "dark";
  className?: string;
}

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  theme = "light",
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = theme === "dark";

  return (
    <div
      className={cn(
        isCenter ? "mx-auto max-w-3xl text-center" : "max-w-2xl text-left",
        className
      )}
    >
      {eyebrow && (
        <span
          className={cn(
            "mb-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em]",
            isDark
              ? "bg-white/10 text-electric-blue border border-white/15"
              : "bg-ice-blue text-deep-navy border border-electric-blue/25"
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-electric-blue" />
          {eyebrow}
        </span>
      )}
      <h2
        className={cn(
          "text-3xl font-extrabold tracking-[-0.02em] sm:text-4xl lg:text-5xl leading-[1.12]",
          isDark ? "text-white" : "text-deep-navy"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            isCenter
              ? "mx-auto mt-4 max-w-[65ch] text-base leading-relaxed sm:text-lg"
              : "mt-4 max-w-[65ch] text-base leading-relaxed sm:text-lg",
            isDark ? "text-ice-blue/80" : "text-slate-600"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
