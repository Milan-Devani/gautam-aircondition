"use client";

import styles from "./CoolingLoader.module.css";

export default function CoolingLoader({
  label = "Preparing the 3D showroom",
  compact = false,
  progress,
}: {
  label?: string;
  compact?: boolean;
  progress?: number;
}) {
  const percent = progress === undefined ? undefined : Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <div className={compact ? `${styles.loader} ${styles.compact}` : styles.loader}>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.assembly}>
          <div className={styles.housing} />
          <div className={styles.coil} />
          <div className={styles.shell}>
            <span className={styles.indicator} />
          </div>
          <div className={styles.vent}>
            <span />
          </div>
          <div className={styles.airflow}>
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>

      <div className={styles.readout}>
        {percent !== undefined && <span className={styles.percent} aria-hidden="true">{percent}%</span>}
        <div
          className={styles.track}
          role="progressbar"
          aria-label={label}
          aria-valuenow={percent}
        >
          <div
            className={percent === undefined ? styles.indeterminate : styles.fill}
            style={percent === undefined ? undefined : { transform: `scaleX(${percent / 100})` }}
          />
        </div>
        <span className={styles.label}>{label}</span>
      </div>
    </div>
  );
}
