import { ArrowDown } from "lucide-react";
import styles from "./TourIntro.module.css";

// Only the homepage's early bootstrap can reveal this layer. It doesn't
// depend on React hydration and it never locks scrolling.
export default function TourIntro() {
  return (
    <div className={styles.intro} data-tour-intro>
      <svg viewBox="0 0 1440 240" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M-20 ${76+i*7} C380 ${-74+i*10} 920 ${350-i*10} 1460 ${83+i*4}`} />
        ))}
      </svg>
      <div className={styles.center}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-skeleton-image="loading" src="/images/brand/gautam-official.png" width="763" height="405" alt="Gautam Air Condition" />
        <div className={styles.meter} role="progressbar" aria-label="Preparing showroom" aria-valuenow={0}>
          <div />
        </div>
        <div className={styles.readout}>
          <span>Preparing showroom</span>
          <span data-tour-percent>0%</span>
        </div>
      </div>
      <button type="button">Enter now <ArrowDown size={16} aria-hidden /></button>
    </div>
  );
}
