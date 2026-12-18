import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  description?: string;
  align?: "left" | "center";
  theme?: "light" | "dark";
  className?: string;
}

export default function SectionHeading({
  title,
  description,
  align = "left",
  theme = "light",
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";
  const isDark = theme === "dark";

  return (
    <div
      data-reveal
      className={cn(
        isCenter ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left",
        className
      )}
    >
      <h2
        className={cn(
          "section-title",
          isDark ? "text-plate" : "text-ink"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 max-w-[60ch] text-base leading-relaxed sm:text-lg",
            isCenter && "mx-auto",
            isDark ? "text-paper-3" : "text-ink-2"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
