"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap } from "gsap";
import { ArrowDown, ChevronDown, RotateCcw, X } from "lucide-react";
import { useGsapContext } from "@/hooks/useGsapContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  CINEMATIC_SCENES, getGalleryIndex, getSceneIndex, SHOWROOM,
} from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACLouverAngle } from "@/components/three/Airflow";
import type { ACPartId } from "@/components/three/ACFilters";
import ShowroomStill, { SHOWROOM_POSTER, SHOWROOM_POSTER_MOBILE } from "./ShowroomPhotos";
import ShowroomHandoff from "./ShowroomHandoff";
import SelectField from "@/components/ui/SelectField";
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
  const still = reducedMotion || renderStatus === "unavailable";

  const applyProgress = useCallback((p: number) => {
    progressRef.current = p;
    setStory(getStory(p));
    setPanelAutomatic(p >= 0.689 && p < 0.823);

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
  const hasControls = renderStatus === "live" && !still;
  const panelOpen = panelOverride ?? panelAutomatic;

  return (
    <section id="home" ref={trackRef} className={styles.track} data-static={still} data-presentation="shop" aria-label="Showroom experience">
      <h1 className="sr-only">Gautam Air Condition showroom</h1>
      <div className={styles.stage} data-showroom-stage>
        <div className={styles.visual} data-showroom-visual data-mode={still ? "still" : renderStatus}>
          <div className={styles.screen}>
            {(still || renderStatus !== "live") && <ShowroomStill src={SHOWROOM_POSTER} mobileSrc={SHOWROOM_POSTER_MOBILE} />}
            {!still && <div className={styles.model} data-ready={renderStatus === "live"} data-interactive={modelChapter && hasControls}>
              <Scene
                progressRef={progressRef}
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
            </div>}
          </div>
          {!still && story === "exterior" && (
            <div className={styles.scrollCue}>
              {renderStatus === "loading" ? <span>Loading showroom <progress max={100} value={loadingProgress} /></span>
                : <span>Scroll to enter <ArrowDown size={16} aria-hidden="true" /></span>}
            </div>
          )}

          {modelChapter && (hasControls || still) && (
            <details className={styles.inspector}>
              <summary>{hasControls ? "Model controls" : "AC components"} <ChevronDown size={16} aria-hidden="true" /></summary>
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
          {(still || story === "handoff") && (
            <ShowroomHandoff className={styles.handoff}>{still ? "Explore the website" : "Continue to the website"}</ShowroomHandoff>
          )}
        </div>

      </div>
    </section>
  );
}
