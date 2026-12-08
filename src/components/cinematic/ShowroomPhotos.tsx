import Image from "next/image";
import styles from "./CinematicExperience.module.css";

export default function ShowroomStill() {
  return (
    <figure className={styles.stillPhoto} data-showroom-still>
      <Image
        src="/images/showroom/cinematic-storefront.webp"
        alt="Gautam Air Condition storefront with glass doors and the showroom behind them"
        fill
        unoptimized
      />
      <figcaption>Showroom guide</figcaption>
    </figure>
  );
}
