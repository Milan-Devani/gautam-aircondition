"use client";

import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, Plus, X } from "lucide-react";
import styles from "./SceneGuide.module.css";

const scenes = [
  ["Glass storefront", 1, 1], ["Entrance", 37, 46],
  ["Reception", 71, 60], ["Main showroom", 55, 68],
  ["Product display", 97, 72], ["Split AC", 157, 197],
  ["Inside the split AC", 182, 226], ["Ceiling cassette", 247, 94],
  ["Outdoor condenser", 265, 89], ["Consultation lounge", 301, 60],
] as const;

const markers = [
  [46, 47, "Evaporator fins", "Closely spaced fins increase the surface area that draws heat from the room air."],
  [77, 49, "Copper bends", "Each bend connects two runs of tubing through the coil."],
  [86, 57, "Electrical compartment", "The controls regulate the fan and respond to the temperature sensors."],
  [35, 72, "Outlet vane", "This moving vane directs cooled air into the room."],
] as const;
const number = (i: number) => String(i + 1).padStart(2, "0");

export default function SceneGuide({ original, still, current, seek, onToggle }: {
  original: boolean; still: boolean; current: () => number;
  seek: (frame: number) => void; onToggle?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<number | null>(null);
  const [part, setPart] = useState<number | null>(null);
  const [loaded, setLoaded] = useState("");
  const [failed, setFailed] = useState(false);
  const index = view ?? 0;
  const [title, frame, legacy] = scenes[index];
  const source = "/showroom/collection-85f3aa82/" + number(index) + ".webp";

  function select(i: number) {
    setPart(null);
    setFailed(false);
    setView((i + scenes.length) % scenes.length);
  }
  function open() {
    const position = current();
    const field = original ? 2 : 1;
    const distance = (i: number) => Math.abs(scenes[i][field] - position);
    select(scenes.reduce((best, _, i) => distance(i) < distance(best) ? i : best, 0));
    dialog.current?.showModal();
  }
  return <>
    <button type="button" className={styles.trigger} aria-haspopup="dialog" onClick={open}>
      <LayoutGrid size={16} aria-hidden /> Explore showroom
    </button>
    <dialog ref={dialog} aria-label="Showroom gallery" className={styles.dialog}
      onClose={() => { setView(null); setLoaded(""); }}
      onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          select(index + (e.key === "ArrowLeft" ? -1 : 1));
        }
      }}>
      {view !== null && <div className={styles.inner}>
        <header>
          <span>{number(index)} / 10</span>
          <h2 aria-live="polite">{title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close gallery"><X /></button>
        </header>
        <div className={styles.photo} aria-busy={source !== loaded && !failed}>
          {/* The browser retains the last decoded image while loading the next full image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={source} alt={title} width="1672" height="941" decoding="async"
            onLoad={e => setLoaded(e.currentTarget.getAttribute("src") || "")} onError={() => setFailed(true)} />
          {failed && <span role="status">Image unavailable. Try another view.</span>}
          {index === 6 && loaded === source && markers.map(([x, y, label], i) =>
            <button type="button" key={label} aria-label={label} aria-pressed={part === i}
              style={{ left: x + "%", top: y + "%" }} onClick={() => setPart(part === i ? null : i)}>
              <Plus size={17} aria-hidden />
            </button>)}
        </div>
        {index === 6 && <div className={styles.detail} aria-live="polite">
          {part === null ? "Select a marker to explore this cutaway." :
            <><strong>{markers[part][2]}</strong> {markers[part][3]}</>}
        </div>}
        <div className={styles.rail}>
          {scenes.map(([name], i) => <button type="button" aria-current={i === index} key={name}
            aria-label={number(i) + " " + name} title={name} onClick={() => select(i)}>{number(i)}</button>)}
        </div>
        <footer>
          <button type="button" aria-label="Previous image" onClick={() => select(index - 1)}><ChevronLeft /></button>
          <button type="button" aria-label="Next image" onClick={() => select(index + 1)}><ChevronRight /></button>
          {onToggle && !still && <button className={styles.switch} type="button" onClick={() => {
            dialog.current?.close(); onToggle();
          }}>{original ? "New tour" : "Original tour"}</button>}
          {!still && (index !== 9 || !original) && <button type="button" className={styles.go} onClick={() => {
            dialog.current?.close(); seek(original ? legacy : frame);
          }}>{original ? "View in tour" : "Go to scene"} <ArrowRight size={17} /></button>}
          {(index === 9 || still) && <a href="/contact">Plan a consultation <ArrowRight size={17} /></a>}
        </footer>
      </div>}
    </dialog>
  </>;
}
