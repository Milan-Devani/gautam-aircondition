"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { seekFrame, useTourScroll } from "@/components/cinematic/useTourScroll";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import ShowroomSequence from "@/components/cinematic/ShowroomSequence";
import { FRAME_COUNT, frameUrl, ORIGINAL_TOUR } from "@/components/cinematic/tourFrames";
import css from "./review.module.css";

const stills = [
  ["1", "Storefront"], ["46", "Glass entrance"], ["60", "Showroom"], ["Interior", "Consultation area"],
  ["Desk", "Reception"], ["Wall", "Split AC display"], ["94", "Ceiling display"], ["Cassette", "Cassette"],
  ["111", "Ducted unit"], ["128", "Split AC"], ["147", "Floor unit"], ["Outdoor", "Outdoor units"],
  ["197", "Panel"], ["226", "Heat exchanger"], ["277", "Cooling airflow"],
];
const count = FRAME_COUNT;
const chapters = [
  [1, "Storefront"], [39, "Through the doors"], [58, "Reception"],
  [86, "Cassette AC"], [103, "Ducted AC"], [120, "Split AC"],
  [138, "Floor-standing AC"], [155, "Split AC close-up"],
  [201, "Inside the split AC"], [255, "Cooling airflow"],
] as const;

function chapterFor(frame: number) {
  return chapters.reduce((active, [start], i) => frame >= start ? i : active, 0);
}

// Comparisons deliberately use the previous release with the same camera index.
function original(frame: number) {
  return `/showroom/${frame <= 32 ? "entry-hd" : "tour-1080p"}/${String(frame).padStart(3, "0")}.webp`;
}

export default function ShowroomReview() {
  const track = useRef<HTMLElement>(null);
  const position = useRef(0);
  const refresh = useRef<(() => void) | null>(null);
  const seek = useRef<HTMLInputElement>(null);
  const [chapter, setChapter] = useState(0);
  const [selection, select] = useState(2);
  const [old, showOld] = useState(false);
  const reduced = useReducedMotion();
  const [id, title] = stills[selection];
  const still = old && Number(id) > 0 ? original(Number(id)) : `/showroom/review/stills/${id}.webp`;
  const update = useCallback((progress: number) => {
    const next = Math.round(progress * (count - 1));
    const previous = Math.round(position.current * (count - 1));
    if (next === previous) return;
    position.current = progress;
    if (seek.current) seek.current.value = String(next);
    const nextChapter = chapterFor(next + 1);
    if (chapterFor(previous + 1) !== nextChapter) setChapter(nextChapter);
    refresh.current?.();
  }, []);
  useTourScroll(track, reduced, update);
  return <main className={css.page}>
    <section id="home" ref={track} className={css.track} data-static={reduced}>
      <div className={css.stage} data-showroom-stage>
        <div className={css.picture}>
          <figure data-showroom-still>
            <Image data-skeleton-image="loading" src={frameUrl(1, false, ORIGINAL_TOUR)} alt="Gautam Air Condition storefront" fill priority unoptimized />
          </figure>
          {!reduced && <ShowroomSequence take={ORIGINAL_TOUR} active progress={position} invalidate={refresh} />}
        </div>
        <div className={css.toolbar}>
          <strong>{String(chapter + 1).padStart(2, "0")}   /   {chapters[chapter][1]}</strong>
          {!reduced && <input aria-label="Scrub the complete showroom tour" ref={seek} type="range" min={0}
            max={count-1} defaultValue={0} onChange={e => seekFrame(track.current, e.currentTarget.valueAsNumber)} />}
          <a href="#stills">View stills ↓</a>
        </div>
      </div>
    </section>
    <section data-reveal className={css.stills} id="stills">
      <header>
        <h1>{title}</h1>
        {Number(id) > 0 && <button aria-pressed={old} onClick={() => showOld(!old)}>
          {old ? "Show new render" : "Compare original"}</button>}
      </header>
      <a className={css.large} href={still} target="_blank" rel="noreferrer">
        <Image key={still} data-skeleton-image="loading" unoptimized width={1920} height={1080} src={still} alt={title} />
      </a>
      <div className={css.choices}>{stills.map(([key, label], index) =>
        <button key={key} aria-pressed={index === selection} onClick={() => {select(index);showOld(false);}}>{label}</button>
      )}</div>
    </section>
  </main>;
}
