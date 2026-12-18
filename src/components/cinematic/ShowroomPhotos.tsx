import { frameUrl, LIVE_TOUR, MOBILE_PACKS, PHONE_MEDIA, MOBILE_MEDIA, PORTRAIT, PORTRAIT_MEDIA, PORTRAIT_WIDTHS, portraitUrl } from "./tourFrames";
import styles from "./CinematicExperience.module.css";

export default function ShowroomStill({ take }: { take?: string }) {
  const width = PORTRAIT_WIDTHS[PORTRAIT_WIDTHS.length - 1];
  return (
    <picture className={styles.stillPhoto} data-showroom-still>
      {PORTRAIT && take === LIVE_TOUR &&
        <source media={PORTRAIT_MEDIA} sizes="100vw" width={width} height={width * 16 / 9}
          srcSet={PORTRAIT_WIDTHS.map(w => portraitUrl(1,w)+" "+w+"w").join(", ")} />}
      {MOBILE_PACKS && take === LIVE_TOUR &&
        <source media={PORTRAIT ? MOBILE_MEDIA : PHONE_MEDIA} srcSet={frameUrl(1, true, take)} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        data-skeleton-image="loading"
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
