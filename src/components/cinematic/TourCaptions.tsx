"use client";

import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { smoothstep01 } from "@/components/animations/scrollTimelines";
import styles from "./TourCaptions.module.css";

const copy = {
  exterior: ["Gautam Air Condition", "Leave the heat outside."],
  entrance: ["", "Step into Gautam AC."],
  brands: ["", "Compare models side by side."],
  tower: ["Tower AC", "Keep your walls free."],
  split: ["Split AC", "Cool just the room you’re in."],
  airflow: ["", "Follow the cool air."],
  ducted: ["Ducted AC", "Cool several rooms through discreet vents."],
  cassette: ["Cassette AC", "Cool air from above."],
  outdoor: ["Outdoor unit", "Here’s where the heat goes."],
  reception: ["", "Which AC fits your space?"],
};

// One-based, inclusive frame windows. Leave camera turns and the cutaway clear.
type Cue = [keyof typeof copy, number, number];
const showroom: Cue[] = [
  ["exterior", 1, 25], ["entrance", 26, 60], ["brands", 83, 114],
  ["tower", 126, 141], ["split", 142, 173], ["airflow", 198, 224],
  ["ducted", 225, 237], ["cassette", 238, 256], ["outdoor", 257, 275],
  ["reception", 282, 301],
];
const legacy: Cue[] = [
  ["exterior", 1, 32], ["entrance", 33, 73], ["cassette", 86, 104],
  ["ducted", 105, 122], ["tower", 135, 160], ["split", 162, 210],
  ["airflow", 260, 301],
];

export default function TourCaptions({ original, still }: { original: boolean; still: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const cues = original ? legacy : showroom;

  useEffect(() => {
    const layer = root.current;
    const stage = layer?.parentElement;
    if (!stage || !layer || still) return;
    const device = navigator as Navigator & { deviceMemory?: number };
    layer.toggleAttribute("data-lean", (device.deviceMemory ?? 8) <= 2 || device.hardwareConcurrency <= 2);
    const captions = layer.querySelectorAll<HTMLElement>("[data-caption]");
    let active = 0;
    let opacity = 1;
    let canvas: HTMLCanvasElement | null;

    function sync() {
      const frame = Number(canvas?.dataset.frame || 1);
      const next = cues.findIndex(([, start, end]) => frame >= start && frame <= end);
      if (active !== next) {
        if (active >= 0) captions[active].hidden = true;
        active = next;
        if (next < 0) return;
        captions[next].hidden = false;
        opacity = -1;
      }
      if (next < 0) return;
      const [, start, end] = cues[next];
      const fraction = (frame - start) / (end - start);
      const amount = smoothstep01(Math.min(start === 1 ? 1 : fraction / .16,
        end === 301 ? 1 : (1 - fraction) / .16));
      if (amount === opacity) return;
      opacity = amount;
      const caption = captions[next];
      caption.style.opacity = String(amount);
      caption.style.setProperty("--offset", String(1 - amount));
      caption.style.visibility = amount === 0 ? "hidden" : "";
    }

    // Both decoders publish data-frame after drawing. Rebind on rotation
    // because the portrait player replaces its canvas.
    const frames = new MutationObserver(sync);
    const attach = () => {
      frames.disconnect();
      canvas = stage.querySelector(":scope > canvas");
      if (canvas) frames.observe(canvas, { attributeFilter: ["data-frame"] });
      sync();
    };
    const replacements = new MutationObserver(attach);
    replacements.observe(stage, { childList: true });
    attach();
    return () => { frames.disconnect(); replacements.disconnect(); };
  }, [cues, still]);

  return (
    <div ref={root} className={styles.layer} data-tour-copy>
      {cues.map(([id], index) => {
        const [label, title] = copy[id];
        return (
          <div key={id} className={styles.caption} data-caption={id} hidden={index !== 0}>
            <div className={styles.text}>
              {label && <p className={styles.label}>{label}</p>}
              <h2>
                {id === "ducted" ? <><span className={styles.long}>{title}</span>
                  <span className={styles.short}>Cooling through discreet vents.</span></> : title}
              </h2>
              {id === "exterior" && !still && (
                <p className={styles.hint}><ArrowDown size={16} aria-hidden /> Scroll to step inside</p>
              )}
              {id === "reception" && <>
                <p className={styles.detail}>Tell us your room size and budget. We’ll help you choose.</p>
                <a href="#contact">Talk to our team <ArrowDown size={17} aria-hidden /></a>
              </>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
