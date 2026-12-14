import { frameUrl } from "./tourFrames";
import styles from "./CinematicExperience.module.css";

export default function ShowroomStill({ take }: { take?: string }) {
  return (
    <figure className={styles.stillPhoto} data-showroom-still>
      {/* The versioned Cycles renders are already encoded in both sizes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={frameUrl(1, false, take)}
        alt="Gautam Air Condition storefront with glass doors and the showroom behind them"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
      />
    </figure>
  );
}
