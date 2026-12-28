"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, ChevronDown, Maximize, Minimize, RotateCcw, X } from "lucide-react";
import { seekFrame, useTourScroll } from "./useTourScroll";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  SHOWROOM,
} from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACLouverAngle } from "@/components/three/Airflow";
import type { ACPartId } from "@/components/three/ACFilters";
import ShowroomSequence from "./ShowroomSequence";
import { FRAME_COUNT, galleryChapter, galleryStops, inspectorPosition, LIVE_TOUR, ORIGINAL_TOUR, PORTRAIT } from "./tourFrames";
import SceneGuide from "./SceneGuide";
import TourCaptions from "./TourCaptions";
import ShowroomStill from "./ShowroomPhotos";
import SelectField from "@/components/ui/SelectField";
import CoolingLoader from "@/components/ui/CoolingLoader";
import styles from "./CinematicExperience.module.css";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false });

const PARTS: Record<ACPartId, { name: string; description: string }> = {
  cover: { name: "Service panel", description: "The top hinges let the front panel lift for filter access." },
  filters: { name: "Air Filter", description: "Catches dust as air enters." },
  coil: { name: "Cooling Coil", description: "Takes heat out of the air." },
  blower: { name: "Blower", description: "Sends cooled air back into the room." },
  louvers: { name: "Louvres", description: "Direct the airflow." },
  controls: { name: "Control board", description: "The electronics read the sensors and coordinate the fan and louver motors." },
  sensor: { name: "Temperature sensor", description: "The sensor measures inlet air temperature and feeds the reading back to the controller." },
};

// Only the optional inspector and the last link change the tour controls.
// Keep the fourteen camera stops independent of React render cycles.
function controlsAt(p: number, original: boolean) {
  if (original) return p >= .978 ? "end" : p >= SHOWROOM.closeUp ? "inspect" : "tour";
  const chapter = galleryChapter(1 + Math.round(p * (FRAME_COUNT - 1)));
  if (chapter === galleryStops.length - 1) return "end";
  return chapter >= 7 && chapter <= 9 ? "inspect" : "tour";
}

const MODES: ACCoolingMode[] = ["quiet", "cool", "turbo"];
const ANGLES: ACLouverAngle[] = ["auto", "high", "direct"];
export default function CinematicExperience() {
  const [take, setTake] = useState(LIVE_TOUR);
  const original = take === ORIGINAL_TOUR;
  const [controls, setControls] = useState<ReturnType<typeof controlsAt>>("tour");
  const inspectorProgress = useRef(0);
  const trackRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const requestFrameRef = useRef<(() => void) | null>(null);
  const redraw = useRef<(() => void) | null>(null);
  const [inspect, setInspect] = useState(false);
  const inspectionProgressRef = useRef<number | null>(null);
  const [renderStatus, setRenderStatus] = useState<"loading" | "live" | "unavailable">("loading");
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [inView, setInView] = useState(true);
  const [fillScreen, setFillScreen] = useState(false);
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
    }
    requestFrameRef.current?.();
    const before = inspectorProgress.current;
    const position = original ? p : inspectorPosition(frame + 1);
    inspectorProgress.current = position;
    const next = controlsAt(p, original);
    if (next !== controlsAt(previous, original)) {
      setControls(next);
      if (next !== "inspect") setInspect(false);
    }
    const panel = position >= 0.689 && position < 0.823;
    if (inspect && panel !== (before >= 0.689 && before < 0.823)) setPanelAutomatic(panel);

    if (inspectionProgressRef.current !== null && Math.abs(p - inspectionProgressRef.current) >= 0.018) {
      inspectionProgressRef.current = null;
      setPanelOverride(null);
      setManualExplode(false);
      setSelectedPart(null);
    }

  }, [original, inspect]);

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

  const modelChapter = controls === "inspect";
  const finalView = controls === "end";
  const part = selectedPart ? PARTS[selectedPart] : null;
  const hasControls = inspect && renderStatus === "live" && !still;
  const panelOpen = panelOverride ?? panelAutomatic;
  const partHint = manualExplode ? null
    : selectedPart === "blower" || selectedPart === "coil" ? "Choose Explode to see this part."
    : !panelOpen && selectedPart === "filters" ? "Open the front panel to see the filter."
    : null;

  function toggleTour() {
    setInspect(false);
    setPanelOverride(null);
    setPanelAutomatic(false);
    setManualExplode(false);
    setSelectedPart(null);
    setControls("tour");
    inspectionProgressRef.current = null;
    progressRef.current = inspectorProgress.current = 0;
    seekFrame(trackRef.current, 0);
    setTake(original ? LIVE_TOUR : ORIGINAL_TOUR);
  }

  return (
    <section id="home" data-take={take} ref={trackRef} className={styles.track} data-static={still}
      data-native={PORTRAIT && !original ? "true" : undefined} aria-label="Showroom experience">
      <h1 className="sr-only">Gautam Air Condition showroom</h1>
      <div className={styles.stage} data-showroom-stage>
        <div className={styles.visual} data-showroom-visual data-native={PORTRAIT && !original ? "true" : undefined} data-fill={fillScreen} data-mode={still ? "still" : inspect ? renderStatus : "tour"}>
          <ShowroomStill key={take + "-poster"} take={take} />
          {!still && <ShowroomSequence key={take} take={take} active={inView && !(inspect && renderStatus === "live")} progress={progressRef} invalidate={redraw} />}
          {!inspect && <TourCaptions key={take + String(still)} original={original} still={still} />}
          {!inspect && <button className={styles.framing} type="button" onClick={() => setFillScreen(fill => !fill)}>
            {fillScreen ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}
            {fillScreen ? "Show full view" : "Fill screen"}
          </button>}
          {!inspect && <div className={styles.guide} data-tour-guide>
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
                const position = inspectorProgress.current;
                setPanelAutomatic(position >= 0.689 && position < 0.823);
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
              {hasControls && <div className={styles.partList} role="group" aria-label="Inspect a component">
                <h2>Inside your AC</h2>
                {(Object.keys(PARTS) as ACPartId[]).map((key) => (
                  <button key={key} type="button" aria-pressed={selectedPart === key} onClick={() => inspectPart(key)}>{PARTS[key].name}</button>
                ))}
              </div>}
            </details>
          )}

          {part && modelChapter && hasControls && (
            <aside className={styles.partNote} aria-label="Selected component" aria-live="polite">
              <button type="button" onClick={() => setSelectedPart(null)} aria-label="Close component details"><X size={17} aria-hidden="true" /></button>
              <h2>{part.name}</h2>
              <p>{partHint ?? part.description}</p>
            </aside>
          )}
          {((finalView && original) || still) && (
            <div className={styles.handoff}>
              <a href="#about">
                Continue to the website <ArrowDown size={18} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
