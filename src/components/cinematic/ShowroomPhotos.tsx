import Image from "next/image";
import styles from "./PhotographicShowroom.module.css";

export const SHOWROOM_POSTER = "/images/showroom/gautam-storefront-poster.webp";
export const SHOWROOM_POSTER_MOBILE = "/images/showroom/gautam-storefront-poster-mobile.webp";

export default function ShowroomStill({ src, mobileSrc }: { src: string; mobileSrc?: string }) {
  return (
    <picture>
      {mobileSrc && <source media="(max-width: 767px)" srcSet={mobileSrc} />}
      <Image
        src={src}
        alt="Illuminated Gautam AC storefront at dusk, with the showroom visible through its glass entrance"
        className={styles.stillPhoto}
        data-showroom-still
        fill
        unoptimized
        loading="eager"
        fetchPriority="high"
      />
    </picture>
  );
}
