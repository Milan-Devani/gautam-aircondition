"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { seekFrame, useTourScroll } from "./useTourScroll";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  GALLERY_PRODUCTS, getGalleryIndex, SHOWROOM,
} from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACLouverAngle } from "@/components/three/Airflow";
import type { ACPartId } from "@/components/three/ACFilters";
import ShowroomSequence from "./ShowroomSequence";
import { FRAME_COUNT, galleryChapter, galleryStops, inspectorPosition, LIVE_TOUR, ORIGINAL_TOUR } from "./tourFrames";
import SceneGuide from "./SceneGuide";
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
// Zero-based slider positions of the original camera holds.
const ORIGINAL_STOPS = [0, 59, 93, 110, 127, 146, 196, 225, 276, 300];

const NEW_STOPS = galleryStops.map(([frame]) => frame - 1);

export default function CinematicExperience() {
  const [take, setTake] = useState(LIVE_TOUR);
  const original = take === ORIGINAL_TOUR;
  const stops = original ? ORIGINAL_STOPS : NEW_STOPS;
  const [tourChapter, setTourChapter] = useState(0);
  const inspectorProgress = useRef(0);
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
    const before = inspectorProgress.current;
    const position = original ? p : inspectorPosition(frame + 1);
    inspectorProgress.current = position;
    if (original) {
      const chapter = getStory(p);
      if (chapter !== getStory(previous)) {
        setStory(chapter);
        if (p < SHOWROOM.closeUp || p >= .978) setInspect(false);
      }
    } else {
      const chapter = galleryChapter(frame + 1);
      if (chapter !== galleryChapter(1 + Math.round(previous * (FRAME_COUNT - 1)))) {
        setTourChapter(chapter);
        if (chapter < 7 || chapter > 9) setInspect(false);
      }
    }
    const panel = position >= 0.689 && position < 0.823;
    if (panel !== (before >= 0.689 && before < 0.823)) setPanelAutomatic(panel);

    if (inspectionProgressRef.current !== null && Math.abs(p - inspectionProgressRef.current) >= 0.018) {
      inspectionProgressRef.current = null;
      setPanelOverride(null);
      setManualExplode(false);
      setSelectedPart(null);
    }

  }, [original]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const intersectionObserver = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    intersectionObserver.observe(track);
    return () => intersectionObserver.disconnect();
  }, []);

  useTourScroll(trackRef, still, applyProgress);

  const onAvailability = useCallback((available: boolean) => {
    setRenderStatus(available ? "live" : "unavailable");
  }, []);

  const onLoadingProgress = useCallback((percent: number) => {
    setLoadingProgress((previous) => Math.max(previous, percent));
  }, []);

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

  const modelChapter = original ? story === "split" || story === "wings" || story === "airflow"
    : tourChapter >= 7 && tourChapter <= 9;
  const finalView = original ? story === "handoff" : tourChapter === NEW_STOPS.length - 1;
  const part = selectedPart ? PARTS[selectedPart] : null;
  const hasControls = inspect && renderStatus === "live" && !still;
  const caption = !original ? galleryStops[tourChapter][1] : typeof story === "number" ? GALLERY_PRODUCTS[story].title : {
    exterior: "Gautam Air Condition", reception: "Inside the showroom", split: "Split AC",
    wings: "Inside the unit", airflow: "Cooling airflow", handoff: "Cooling airflow",
  }[story];
  const panelOpen = panelOverride ?? panelAutomatic;
  const chapter = !original ? tourChapter : typeof story === "number" ? story + 2 :
    { exterior: 0, reception: 1, split: 6, wings: 7, airflow: 8, handoff: 9 }[story];

  function toggleTour() {
    setInspect(false);
    setPanelOverride(null);
    setPanelAutomatic(false);
    setManualExplode(false);
    setSelectedPart(null);
    setStory("exterior");
    setTourChapter(0);
    inspectionProgressRef.current = null;
    progressRef.current = inspectorProgress.current = 0;
    if (scrubber.current) scrubber.current.value = "0";
    seekFrame(trackRef.current, 0);
    setTake(original ? LIVE_TOUR : ORIGINAL_TOUR);
  }

  return (
    <section id="home" data-take={take} ref={trackRef} className={styles.track} data-static={still} aria-label="Showroom experience">
      <h1 className="sr-only">Gautam Air Condition showroom</h1>
      <div className={styles.stage} data-showroom-stage>
        <div className={styles.visual} data-showroom-visual data-mode={still ? "still" : inspect ? renderStatus : "tour"}>
          <div className={styles.tourTitle}>
            <div className={styles.chapterRow}>
              <p>Showroom tour</p>
              {!still && <div className={styles.stepper}>
                <button type="button" aria-label="Previous showroom view" disabled={chapter === 0}
                  onClick={() => seekFrame(trackRef.current, stops[chapter - 1])}><ChevronLeft size={21} /></button>
                <button type="button" aria-label="Next showroom view" disabled={chapter === stops.length - 1}
                  onClick={() => seekFrame(trackRef.current, stops[chapter + 1])}><ChevronRight size={21} /></button>
              </div>}
            </div>
            <h2>{caption}</h2>
          </div>
          <ShowroomStill key={take + "-poster"} take={take} />
          {!still && <ShowroomSequence key={take} take={take} active={inView && !(inspect && renderStatus === "live")} progress={progressRef} invalidate={redraw} />}
          <div className={styles.caption}>
            {!still && (
              <label className={styles.seek}>
                <span>Entrance</span>
                <input ref={scrubber} type="range" min="0" max={FRAME_COUNT - 1} defaultValue="0"
                  aria-label="Showroom tour position"
                  onChange={event => seekFrame(trackRef.current, event.currentTarget.valueAsNumber)} />
                <span>{original ? "Cooling" : "Lounge"}</span>
              </label>
            )}
            <a href="#about">Continue to the website <ArrowDown size={17} /></a>
          </div>
          {!inspect && <div className={styles.guide}>
            <SceneGuide original={original} still={still}
              current={() => 1 + Math.round(progressRef.current * (FRAME_COUNT - 1))}
              seek={frame => seekFrame(trackRef.current, frame - 1)}
              onToggle={LIVE_TOUR === ORIGINAL_TOUR ? undefined : toggleTour} />
          </div>}
          {inspect && modelChapter && !still && renderStatus !== "unavailable" && (
            <div className={styles.model} data-interactive={modelChapter && hasControls}>
              <Scene
                progressRef={inspectorProgress}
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
          {(finalView || still) && (
            <div className={styles.handoff}>
              <a href={still || original ? "#about" : "#contact"}>
                {still || original ? "Continue to the website" : "Plan a consultation"} <ArrowDown size={18} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
