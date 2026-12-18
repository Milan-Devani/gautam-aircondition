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
        "brand-art relative block aspect-[763/405] shrink-0",
        className
      )}
    >
      <Image
        data-skeleton-image="loading"
        src={businessConfig.logoPath}
        alt={`${businessConfig.name} — The Total Cooling Solution`}
        fill
        priority={priority}
        sizes={priority ? "116px" : "240px"}
        unoptimized
        className="object-contain"
      />
    </span>
  );
}
