import { frameUrl, LIVE_TOUR, MOBILE_PACKS, PHONE_MEDIA } from "./tourFrames";
import styles from "./CinematicExperience.module.css";

export default function ShowroomStill({ take }: { take?: string }) {
  return (
    <picture className={styles.stillPhoto} data-showroom-still>
      {MOBILE_PACKS && take === LIVE_TOUR &&
        <source media={PHONE_MEDIA} srcSet={frameUrl(1, true, take)} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={frameUrl(1, false, take)}
        alt="Gautam Air Condition storefront with glass doors and the showroom behind them"
        width={1920}
        height={1080}
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  );
}
