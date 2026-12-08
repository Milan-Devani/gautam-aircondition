import Image from "next/image";
import { businessConfig } from "@/data/business";
import { cn } from "@/lib/utils";

export default function BrandLogo({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative block aspect-[20/11] shrink-0",
        className
      )}
    >
      <Image
        src={businessConfig.logoPath}
        alt={`${businessConfig.name} — The Total Cooling Solution`}
        fill
        priority={priority}
        sizes={priority ? "116px" : "240px"}
        quality={95}
        className="object-contain"
      />
    </span>
  );
}
