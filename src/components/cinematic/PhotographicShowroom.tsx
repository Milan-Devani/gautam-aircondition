"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { useGsapContext } from "@/hooks/useGsapContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import ShowroomHandoff from "./ShowroomHandoff";
import ShowroomStill from "./ShowroomPhotos";
import styles from "./PhotographicShowroom.module.css";

export type ShowroomVideoSource = {
  src: string;
  type: "video/mp4" | "video/webm";
  size: "desktop" | "mobile";
};

const FRAME_RATE = 30;

export default function PhotographicShowroom({
  sources,
  poster,
  mobilePoster,
}: {
  sources: ShowroomVideoSource[];
  poster: string;
  mobilePoster?: string;
}) {
  const trackRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef(0);
  const scheduleSeek = useRef<(() => void) | null>(null);
  const reducedMotion = useReducedMotion();
  const [status, setStatus] = useState<"loading" | "live" | "unavailable">("loading");
  const still = reducedMotion || sources.length === 0 || status === "unavailable";

  useGsapContext((_context, { prefersReducedMotion }) => {
    const track = trackRef.current;
    if (still || prefersReducedMotion || !track) return;

    const updateProgress = (trigger: ScrollTrigger) => {
      progressRef.current = trigger.progress;
      scheduleSeek.current?.();
    };
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      onUpdate: updateProgress,
      onRefresh: updateProgress,
    });
    updateProgress(trigger);
  }, { scope: trackRef, dependencies: [still] });

  useEffect(() => {
    const video = videoRef.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const preferredSize = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
    const supported = sources.filter(({ type }) => video.canPlayType(type));
    const candidates = [
      ...supported.filter(({ size }) => size === preferredSize),
      ...supported.filter(({ size }) => size !== preferredSize),
    ];
    let nextSource = 0;
    let animationFrame: number | null = null;
    let requestedFrame = -1;
    let revealed = false;

    const seek = () => {
      animationFrame = null;
      // Keep one seek in flight. On seeked, read the newest scroll position.
      if (video.seeking || !Number.isFinite(video.duration) || video.duration <= 0) return;

      const lastFrame = Math.max(0, Math.round(video.duration * FRAME_RATE) - 1);
      const targetFrame = Math.round(progressRef.current * lastFrame);
      if (targetFrame !== requestedFrame) {
        requestedFrame = targetFrame;
        // Sample within the frame so rounding at its timestamp cannot select its neighbor.
        video.currentTime = Math.min((targetFrame + 0.25) / FRAME_RATE, video.duration);
      }
      if (!revealed && !video.seeking && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        revealed = true;
        setStatus("live");
      }
    };

    const schedule = () => {
      if (animationFrame === null) animationFrame = requestAnimationFrame(seek);
    };

    const loadNextSource = () => {
      const source = candidates[nextSource++];
      requestedFrame = -1;
      revealed = false;
      if (!source) {
        setStatus("unavailable");
        return;
      }
      setStatus("loading");
      video.src = source.src;
    };

    scheduleSeek.current = schedule;
    video.addEventListener("loadedmetadata", schedule);
    video.addEventListener("loadeddata", schedule);
    video.addEventListener("seeked", schedule);
    video.addEventListener("error", loadNextSource);
    loadNextSource();

    return () => {
      scheduleSeek.current = null;
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("loadeddata", schedule);
      video.removeEventListener("seeked", schedule);
      video.removeEventListener("error", loadNextSource);
      video.removeAttribute("src");
      video.load();
    };
  }, [sources, still]);

  return (
    <section id="home" ref={trackRef} className={styles.track} data-static={still} data-presentation="video" aria-label="Showroom experience">
      <h1 className="sr-only">Gautam Air Condition showroom</h1>
      <div className={styles.stage} data-showroom-stage>
        <div className={styles.visual} data-showroom-visual data-mode={still ? "still" : status}>
          <ShowroomStill src={poster} mobileSrc={mobilePoster} />
          {!still && (
            <video
              ref={videoRef}
              className={styles.video}
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              disablePictureInPicture
            />
          )}
        </div>
        <ShowroomHandoff className={styles.handoff}>Explore the website</ShowroomHandoff>
      </div>
    </section>
  );
}
