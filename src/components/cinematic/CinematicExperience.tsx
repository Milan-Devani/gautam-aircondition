"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap } from "gsap";
import { ArrowDown, ChevronDown, RotateCcw, X } from "lucide-react";
import { useGsapContext } from "@/hooks/useGsapContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useSmoothScroll } from "@/components/ui/SmoothScrollProvider";
import {
  CINEMATIC_SCENES, GALLERY_PRODUCTS, getGalleryIndex, getSceneIndex, SHOWROOM,
} from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACLouverAngle } from "@/components/three/Airflow";
import type { ACPartId } from "@/components/three/ACFilters";
import ShowroomSequence from "./ShowroomSequence";
import { FRAME_COUNT } from "./tourFrames";
import ShowroomStill from "./ShowroomPhotos";
import SelectField from "@/components/ui/SelectField";
import CoolingLoader from "@/components/ui/CoolingLoader";
import styles from "./CinematicExperience.module.css";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false });

const PARTS: Record<ACPartId, { name: string; description: string }> = {
  cover: { name: "Service panel", description: "The top hinges let the front panel lift for filter access." },
  filters: { name: "Mesh filters", description: "The removable screens catch dust before the air reaches the coil." },
  coil: { name: "Evaporator coil", description: "Refrigerant in the copper tubes absorbs heat as room air passes over the aluminum fins." },
  blower: { name: "Cross-flow blower", description: "The long rotor draws air through the coil and pushes it across the width of the outlet." },
  louvers: { name: "Airflow louvers", description: "Horizontal blades and vertical fins guide the air leaving the unit." },
  controls: { name: "Control board", description: "The electronics read the sensors and coordinate the fan and louver motors." },
  sensor: { name: "Temperature sensor", description: "The sensor measures inlet air temperature and feeds the reading back to the controller." },
};

function getStory(progress: number) {
  if (progress < SHOWROOM.entrance) return "exterior";
  if (progress < SHOWROOM.gallery) return "reception";
  if (progress < SHOWROOM.closeUp) return getGalleryIndex(progress);
  if (progress < 0.665) return "split";
  if (progress < SHOWROOM.airflow) return "wings";
  if (progress >= 0.978) return "handoff";
  return "airflow";
}

const MODES: ACCoolingMode[] = ["quiet", "cool", "turbo"];
const ANGLES: ACLouverAngle[] = ["auto", "high", "direct"];

export default function CinematicExperience() {
  const trackRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const requestFrameRef = useRef<(() => void) | null>(null);
  const scrubber = useRef<HTMLInputElement>(null);
  const redraw = useRef<(() => void) | null>(null);
  const [inspect, setInspect] = useState(false);
  const inspectionProgressRef = useRef<number | null>(null);
  const [story, setStory] = useState<ReturnType<typeof getStory>>("exterior");
  const [renderStatus, setRenderStatus] = useState<"loading" | "live" | "unavailable">("loading");
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [inView, setInView] = useState(true);
  const [selectedPart, setSelectedPart] = useState<ACPartId | null>(null);
  const [hoveredPart, setHoveredPart] = useState<ACPartId | null>(null);
  const [powerOn, setPowerOn] = useState(true);
  const [coolingMode, setCoolingMode] = useState<ACCoolingMode>("cool");
  const [louverAngle, setLouverAngle] = useState<ACLouverAngle>("auto");
  const [manualExplode, setManualExplode] = useState(false);
  const [panelOverride, setPanelOverride] = useState<boolean | null>(null);
  const [panelAutomatic, setPanelAutomatic] = useState(false);
  const [cameraRevision, setCameraRevision] = useState(0);
  const reducedMotion = useReducedMotion();
  const smoothScroll = useSmoothScroll();
  const still = reducedMotion;

  const applyProgress = useCallback((p: number) => {
    const previous = progressRef.current;
    progressRef.current = p;
    const frame = Math.round(p * (FRAME_COUNT - 1));
    if (frame !== Math.round(previous * (FRAME_COUNT - 1))) {
      redraw.current?.();
      if (scrubber.current) scrubber.current.value = String(frame);
    }
    requestFrameRef.current?.();
    const chapter = getStory(p);
    if (chapter !== getStory(previous)) {
      setStory(chapter);
      if (p < SHOWROOM.closeUp || p >= .978) setInspect(false);
    }
    const panel = p >= 0.689 && p < 0.823;
    if (panel !== (previous >= 0.689 && previous < 0.823)) setPanelAutomatic(panel);

    if (inspectionProgressRef.current !== null && Math.abs(p - inspectionProgressRef.current) >= 0.018) {
      inspectionProgressRef.current = null;
      setPanelOverride(null);
      setManualExplode(false);
      setSelectedPart(null);
    }

  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const intersectionObserver = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    intersectionObserver.observe(track);
    return () => intersectionObserver.disconnect();
  }, []);

  useGsapContext((_context, { prefersReducedMotion }) => {
    if (!trackRef.current) return;
    if (prefersReducedMotion || still) {
      applyProgress(CINEMATIC_SCENES[getSceneIndex(progressRef.current)].progress);
      return;
    }

    const playhead = { position: 0 };
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: trackRef.current, start: "top top", end: "bottom bottom", scrub: true },
      onUpdate: () => applyProgress(playhead.position),
    });
    timeline.to(playhead, { position: 1, duration: 1, ease: "none" });
    applyProgress(timeline.scrollTrigger?.progress ?? 0);
  }, { scope: trackRef, dependencies: [still, applyProgress] });

  const onAvailability = useCallback((available: boolean) => {
    setRenderStatus(available ? "live" : "unavailable");
  }, []);

  const onLoadingProgress = useCallback((percent: number) => {
    setLoadingProgress((previous) => Math.max(previous, percent));
  }, []);

  const seek = (frame: number) => {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const offset = top + (track.offsetHeight - window.innerHeight) * frame / (FRAME_COUNT - 1);
    const lenis = smoothScroll?.current;
    if (lenis) lenis.scrollTo(offset, { immediate: true });
    else window.scrollTo({ top: offset, behavior: "instant" });
  };

  const finishScroll = () => {
    smoothScroll?.current?.scrollTo(window.scrollY, { immediate: true, force: true });
  };

  const inspectPart = (part: ACPartId) => {
    inspectionProgressRef.current = progressRef.current;
    setSelectedPart(part);
  };

  const togglePanel = () => {
    inspectionProgressRef.current = progressRef.current;
    setPanelOverride((opening) => !(opening ?? panelAutomatic));
  };

  const toggleExplode = () => {
    inspectionProgressRef.current = progressRef.current;
    setManualExplode((open) => !open);
  };

  const modelChapter = story === "split" || story === "wings" || story === "airflow";
  const part = selectedPart ? PARTS[selectedPart] : null;
  const hasControls = inspect && renderStatus === "live" && !still;
  const caption = typeof story === "number" ? GALLERY_PRODUCTS[story].title : {
    exterior: "Gautam Air Condition", reception: "Inside the showroom", split: "Split AC",
    wings: "Inside the unit", airflow: "Cooling airflow", handoff: "Cooling airflow",
  }[story];
  const panelOpen = panelOverride ?? panelAutomatic;

  return (
    <section id="home" ref={trackRef} className={styles.track} data-static={still} aria-label="Showroom experience">
      <h1 className="sr-only">Gautam Air Condition showroom</h1>
      <div className={styles.stage} data-showroom-stage>
        <div className={styles.visual} data-showroom-visual data-ceiling={story === "reception" || story === 0} data-mode={still ? "still" : inspect ? renderStatus : "tour"}>
          <div className={styles.tourTitle}>
            <p>Showroom tour</p>
            <h2>{caption}</h2>
          </div>
          <ShowroomStill />
          {!still && <ShowroomSequence active={inView && !(inspect && renderStatus === "live")} progress={progressRef} invalidate={redraw} />}
          <div className={styles.caption}>
            {!still && (
              <label className={styles.seek}>
                <span>Entrance</span>
                <input ref={scrubber} type="range" min="0" max={FRAME_COUNT - 1} defaultValue="0"
                  aria-label="Showroom tour position"
                  onChange={event => seek(event.currentTarget.valueAsNumber)} />
                <span>Cooling</span>
              </label>
            )}
            <a href="#about" onClick={finishScroll}>Continue to the website <ArrowDown size={17} /></a>
          </div>
          {inspect && modelChapter && !still && renderStatus !== "unavailable" && (
            <div className={styles.model} data-interactive={modelChapter && hasControls}>
              <Scene
                progressRef={progressRef}
                requestFrameRef={requestFrameRef}
                isVisible={inView}
                powerOn={powerOn}
                coolingMode={coolingMode}
                louverAngle={louverAngle}
                manualExplode={manualExplode}
                panelOverride={panelOverride}
                cameraRevision={cameraRevision}
                highlightedPart={hoveredPart ?? selectedPart}
                onHoverPart={setHoveredPart}
                onSelectPart={inspectPart}
                onAvailable={onAvailability}
                onLoadingProgress={onLoadingProgress}
              />
            </div>
          )}
          {inspect && !still && renderStatus === "loading" && (
            <div className={styles.preload}>
              <CoolingLoader progress={loadingProgress} />
            </div>
          )}

          {modelChapter && !still && (
            <details className={styles.inspector} onToggle={event => {
              const open = event.currentTarget.open;
              setInspect(open);
              setSelectedPart(null);
              if (open) {
                setLoadingProgress(0);
                setRenderStatus("loading");
              }
            }}>
              <summary>{inspect ? "Return to tour" : "Inspect AC"} <ChevronDown size={16} aria-hidden="true" /></summary>
              {hasControls && (
                <div className={styles.controls} role="group" aria-label="Split AC controls">
                  <button type="button" onClick={() => setPowerOn((power) => !power)} aria-pressed={powerOn}>{powerOn ? "Power on" : "Standby"}</button>
                  <div className={styles.controlField}>
                    <label htmlFor="showroom-cooling-mode">Mode</label>
                    <SelectField id="showroom-cooling-mode" compact value={coolingMode}
                      onValueChange={(value) => setCoolingMode(value as ACCoolingMode)}
                      options={MODES.map((mode) => ({ value: mode, label: mode.charAt(0).toUpperCase() + mode.slice(1) }))} />
                  </div>
                  <div className={styles.controlField}>
                    <label htmlFor="showroom-louver-angle">Louver angle</label>
                    <SelectField id="showroom-louver-angle" compact value={louverAngle}
                      onValueChange={(value) => setLouverAngle(value as ACLouverAngle)}
                      options={ANGLES.map((angle) => ({ value: angle, label: angle.charAt(0).toUpperCase() + angle.slice(1) }))} />
                  </div>
                  <button type="button" onClick={togglePanel} aria-pressed={panelOpen}>Front panel</button>
                  <button type="button" onClick={toggleExplode} aria-pressed={manualExplode}>Explode</button>
                  <button type="button" onClick={() => setCameraRevision((revision) => revision + 1)}><RotateCcw size={15} aria-hidden="true" /> Reset camera</button>
                </div>
              )}
              <div className={styles.partList} role="group" aria-label="Inspect a component">
                {(Object.keys(PARTS) as ACPartId[]).map((key) => (
                  <button key={key} type="button" aria-pressed={selectedPart === key} onClick={() => inspectPart(key)}>{PARTS[key].name}</button>
                ))}
              </div>
            </details>
          )}

          {part && modelChapter && (
            <aside className={styles.partNote} aria-label="Selected component" aria-live="polite">
              <button type="button" onClick={() => setSelectedPart(null)} aria-label="Close component details"><X size={17} aria-hidden="true" /></button>
              <h2>{part.name}</h2>
              <p>{part.description}</p>
            </aside>
          )}
          {(story === "handoff" || still) && (
            <div className={styles.handoff}>
              <a href="#about" onClick={finishScroll}>Continue to the website <ArrowDown size={20} aria-hidden="true" /></a>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
