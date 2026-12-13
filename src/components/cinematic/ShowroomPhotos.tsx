import Image from "next/image";
import { frameUrl } from "./tourFrames";
import styles from "./CinematicExperience.module.css";

export default function ShowroomStill() {
  return (
    <figure className={styles.stillPhoto} data-showroom-still>
      <Image
        src={frameUrl(1)}
        alt="Gautam Air Condition storefront with glass doors and the showroom behind them"
        fill
        priority
        unoptimized
      />
    </figure>
  );
}
