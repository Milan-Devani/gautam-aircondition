"use client";

import {
  Component, Suspense, useEffect, useMemo, useRef, useState,
  type MutableRefObject, type PointerEvent, type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, useProgress } from "@react-three/drei";
import { ACESFilmicToneMapping, SRGBColorSpace, type WebGLRenderer } from "three";
import ACModel from "./ACModel";
import Airflow, { type ACLouverAngle } from "./Airflow";
import CameraRig, { type ProductOrbit } from "./CameraRig";
import ShowroomWorld, { preloadShowroom } from "./ShowroomWorld";
import { easeBetween } from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "./ACFan";
import type { ACPartId } from "./ACFilters";

interface SceneProps {
  progressRef: MutableRefObject<number>;
  isVisible: boolean;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  panelOverride: boolean | null;
  cameraRevision: number;
  highlightedPart: ACPartId | null;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
  onAvailable: (available: boolean) => void;
  onLoadingProgress: (percent: number) => void;
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; onAvailable: SceneProps["onAvailable"] }, { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch() { this.props.onAvailable(false); }
  render() { return this.state.hasError ? null : this.props.children; }
}

function softwareRenderer(renderer: WebGLRenderer) {
  const context = renderer.getContext();
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /swiftshader|llvmpipe|software rasterizer|basic render/i.test(name);
}

function FrameBudget({ compact }: { compact: boolean }) {
  const setDpr = useThree((state) => state.setDpr);
  const renderer = useThree((state) => state.gl);
  const software = useMemo(() => softwareRenderer(renderer), [renderer]);
  const maxDpr = Math.min(software ? .85 : compact ? 1.10 : 1.5, window.devicePixelRatio);
  const sample = useRef({ time: 0, frames: 0, good: 0, dpr: maxDpr, first: true });
  useEffect(() => {
    sample.current = { time: 0, frames: 0, good: 0, dpr: maxDpr, first: true };
    setDpr(maxDpr);
  }, [maxDpr, setDpr]);

  useFrame((_, delta) => {
    const budget = sample.current;
    if (document.hidden || delta > .25) return;
    budget.time += delta;
    budget.frames++;
    if (budget.time < 1.20) return;
    const fps = budget.frames / budget.time;
    budget.time = 0;
    budget.frames = 0;
    if (budget.first) {
      budget.first = false;
      return;
    }
    budget.good = fps >= 59 ? budget.good + 1 : 0;
    const floor = compact || software ? .64 : .74;
    const target = fps < 53 ? Math.min(maxDpr, Math.max(floor, budget.dpr - .14))
      : budget.good >= 4 ? Math.min(maxDpr, budget.dpr + .10) : budget.dpr;
    if (Math.abs(target - budget.dpr) > .015) {
      budget.dpr = target;
      budget.good = 0;
      setDpr(target);
    }
  });

  return null;
}

function RendererReady({
  onAvailable, onLoadingProgress, progressRef,
}: {
  onAvailable: SceneProps["onAvailable"];
  onLoadingProgress: SceneProps["onLoadingProgress"];
  progressRef: SceneProps["progressRef"];
}) {
  const { gl, scene, camera } = useThree();
  useFrame(() => {
    gl.toneMappingExposure = .93 + easeBetween(progressRef.current, .132, .302) * .08;
  }, -2);

  useEffect(() => {
    let live = true;
    onLoadingProgress(95);
    gl.compileAsync(scene, camera).then(
      () => { if (live) onAvailable(true); },
      () => { if (live) onAvailable(false); }
    );
    const contextLost = () => onAvailable(false);
    gl.domElement.addEventListener("webglcontextlost", contextLost);
    return () => {
      live = false;
      gl.domElement.removeEventListener("webglcontextlost", contextLost);
    };
  }, [gl, scene, camera, onAvailable, onLoadingProgress]);

  return null;
}

function ShowroomRender({
  orbitRef, onSelectPart, ...props
}: SceneProps & { orbitRef: MutableRefObject<ProductOrbit> }) {
  const { size } = useThree();
  const compact = size.width < 760;
  return (
    <>
      <color attach="background" args={["#c5d3dc"]} />
      <fog attach="fog" args={["#c5d3dc", 22, 62]} />
      <hemisphereLight args={["#f6f7fa", "#817160", .53]} />
      <directionalLight position={[3.1, 6.8, 5.7]} intensity={1.47} color="#ffedd6" />
      <pointLight position={[0.4, 3.04, -3.33]} intensity={41} distance={8.5} decay={2} color="#ffe5c3" />
      <pointLight position={[0, 3.05, -7.5]} intensity={48} distance={8.8} decay={2} color="#fff0d8" />
      <pointLight position={[1.33, 3.07, -12.61]} intensity={48} distance={8.5} decay={2} color="#ffe2b6" />
      <Environment files="/models/showroom/studio.hdr" environmentIntensity={0.54} />
      <ShowroomWorld progressRef={props.progressRef}>
        <ACModel
          progressRef={props.progressRef}
          powerOn={props.powerOn}
          coolingMode={props.coolingMode}
          louverAngle={props.louverAngle}
          manualExplode={props.manualExplode}
          panelOverride={props.panelOverride}
          highlightedPart={props.highlightedPart}
          onHoverPart={props.onHoverPart}
          onSelectPart={onSelectPart}
        >
          <Airflow
            progressRef={props.progressRef}
            powerOn={props.powerOn}
            coolingMode={props.coolingMode}
            louverAngle={props.louverAngle}
            manualExplode={props.manualExplode || props.panelOverride === true}
            deviceTier={compact ? "mobile" : "desktop"}
          />
        </ACModel>
      </ShowroomWorld>
      <CameraRig progressRef={props.progressRef} orbitRef={orbitRef} />
      <FrameBudget compact={compact} />
      <RendererReady
        progressRef={props.progressRef}
        onAvailable={props.onAvailable}
        onLoadingProgress={props.onLoadingProgress}
      />
    </>
  );
}

export default function Scene(props: SceneProps) {
  const { progressRef, isVisible, cameraRevision, onSelectPart, onAvailable, onLoadingProgress } = props;
  const assetProgress = useProgress(({ item, progress }) =>
    item.startsWith("/models/showroom/") && Number.isFinite(progress) ? progress : null
  );
  const [supported, setSupported] = useState(false);
  const orbitRef = useRef<ProductOrbit>({ yaw: 0, pitch: 0, dragging: false, anchor: 0 });
  const startPointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const wasDragged = useRef(false);

  useEffect(() => {
    if (assetProgress !== null) onLoadingProgress(assetProgress * .9);
  }, [assetProgress, onLoadingProgress]);

  useEffect(() => {
    let webgl: WebGL2RenderingContext | null = null;
    try {
      const probe = document.createElement("canvas");
      probe.width = probe.height = 1;
      webgl = probe.getContext("webgl2");
    } catch {
      // Drivers can reject creating a context even when the API is present.
    }
    if (!webgl) {
      onAvailable(false);
      return;
    }
    webgl.getExtension("WEBGL_lose_context")?.loseContext();
    preloadShowroom();
    setSupported(true);
  }, [onAvailable]);
  useEffect(() => {
    orbitRef.current = { yaw: 0, pitch: 0, dragging: false, anchor: progressRef.current };
  }, [cameraRevision, progressRef]);

  const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || progressRef.current < .61) return;
    wasDragged.current = false;
    startPointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    orbitRef.current.anchor = progressRef.current;
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = startPointer.current;
    if (!pointer || event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    const orbit = orbitRef.current;
    if (!orbit.dragging && Math.hypot(dx, dy) < 5) return;
    if (!orbit.dragging) {
      orbit.dragging = true;
      wasDragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    orbit.yaw = Math.max(-.49, Math.min(.49, orbit.yaw - dx * .005));
    orbit.pitch = Math.max(-.21, Math.min(.24, orbit.pitch + dy * .004));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  };

  const finishDrag = () => {
    startPointer.current = null;
    orbitRef.current.dragging = false;
  };

  if (!supported) return null;

  return (
    <WebGLErrorBoundary onAvailable={onAvailable}>
      <div
        className="h-full w-full select-none"
        role="group"
        aria-label="Live 3D showroom"
        style={{ touchAction: "pan-y" }}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={finishDrag}
        onLostPointerCapture={finishDrag}
      >
        <Canvas
          frameloop={isVisible ? "always" : "never"}
          camera={{ position: [0, 1.78, 9.65], fov: 42, near: .075, far: 68 }}
          dpr={1}
          gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping;
            gl.outputColorSpace = SRGBColorSpace;
          }}
        >
          <Suspense fallback={null}>
            <ShowroomRender {...props} orbitRef={orbitRef} onSelectPart={(part) => {
              if (!wasDragged.current && progressRef.current >= .61) onSelectPart(part);
            }} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
