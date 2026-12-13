"use client";

import {
  Component, Suspense, useEffect, useMemo, useRef, useState,
  type MutableRefObject, type PointerEvent, type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, useProgress } from "@react-three/drei";
import { ACESFilmicToneMapping, Object3D, SRGBColorSpace } from "three";
import ACModel from "./ACModel";
import type { ACLouverAngle } from "./Airflow";
import CameraRig, { type ProductOrbit } from "./CameraRig";
import ShowroomWorld, { preloadShowroom } from "./ShowroomWorld";
import { easeBetween } from "@/components/animations/scrollTimelines";
import type { ACCoolingMode } from "./ACFan";
import type { ACPartId } from "./ACFilters";

interface SceneProps {
  progressRef: MutableRefObject<number>;
  requestFrameRef: MutableRefObject<(() => void) | null>;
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

function softwareRenderer(context: WebGL2RenderingContext) {
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /swiftshader|llvmpipe|software rasterizer|basic render/i.test(name);
}

function FrameBudget({ compact, software, onDprChange }: {
  compact: boolean; software: boolean; onDprChange: (dpr: number) => void;
}) {
  const maxDpr = Math.min(software ? .62 : compact ? 1.10 : 1.5, window.devicePixelRatio);
  const sample = useRef({ time: 0, frames: 0, good: 0, dpr: maxDpr, first: true });
  useEffect(() => {
    sample.current = { time: 0, frames: 0, good: 0, dpr: maxDpr, first: true };
    onDprChange(maxDpr);
  }, [maxDpr, onDprChange]);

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
    const floor = software ? .46 : compact ? .64 : .74;
    const target = fps < 53 ? Math.min(maxDpr, Math.max(floor, budget.dpr - .14))
      : budget.good >= 4 ? Math.min(maxDpr, budget.dpr + .10) : budget.dpr;
    if (Math.abs(target - budget.dpr) > .015) {
      budget.dpr = target;
      budget.good = 0;
      onDprChange(target);
    }
  });

  return null;
}

function RendererReady({
  onAvailable, onLoadingProgress, progressRef, requestFrameRef,
}: {
  onAvailable: SceneProps["onAvailable"];
  onLoadingProgress: SceneProps["onLoadingProgress"];
  progressRef: SceneProps["progressRef"];
  requestFrameRef: SceneProps["requestFrameRef"];
}) {
  const { gl, scene, camera, invalidate } = useThree();
  useFrame(() => {
    gl.toneMappingExposure = .95 + easeBetween(progressRef.current, .132, .302) * .045;
  }, -2);

  useEffect(() => {
    let live = true;
    requestFrameRef.current = invalidate;
    onLoadingProgress(95);
    gl.compileAsync(scene, camera).then(
      () => {
        if (!live) return;
        invalidate();
        onAvailable(true);
      },
      () => { if (live) onAvailable(false); }
    );
    const contextLost = () => onAvailable(false);
    gl.domElement.addEventListener("webglcontextlost", contextLost);
    return () => {
      live = false;
      requestFrameRef.current = null;
      gl.domElement.removeEventListener("webglcontextlost", contextLost);
    };
  }, [gl, scene, camera, invalidate, requestFrameRef, onAvailable, onLoadingProgress]);

  return null;
}

const WALL_WASHES = [
  { position: [-2.45, 3.11, -3.77], aim: [-4.13, 1.99, -3.99], power: 18 },
  { position: [-2.55, 3.11, -8.26], aim: [-4.13, 1.96, -7.74], power: 16 },
  { position: [-2.49, 3.11, -10.44], aim: [-4.13, 1.74, -9.85], power: 14 },
  { position: [1.94, 3.14, -5.12], aim: [4.11, 1.88, -5.48], power: 20 },
  { position: [0, 3.20, -12.78], aim: [0, 1.70, -13.85], power: 15 },
] satisfies { position: [number, number, number]; aim: [number, number, number]; power: number }[];

function ShowroomLighting() {
  const fixtureTargets = useMemo(() => WALL_WASHES.map(({ aim }) => {
    const target = new Object3D();
    target.position.set(...aim);
    return target;
  }), []);

  return (
    <>
      <hemisphereLight args={["#eef4ff", "#d4bda4", .63]} />
      <directionalLight position={[3.1, 6.8, 5.7]} intensity={1.37} color="#fff1df" />
      <pointLight position={[0, 2.59, -2.47]} intensity={9} distance={7.4} decay={2} color="#fff0de" />
      <pointLight position={[0, 2.55, -7.18]} intensity={13} distance={7.5} decay={2} color="#fff1df" />
      <pointLight position={[1.23, 2.56, -11.48]} intensity={16} distance={7.7} decay={2} color="#ffe4bc" />
      {WALL_WASHES.map(({ position, power }, index) => (
        <group key={index}>
          <primitive object={fixtureTargets[index]} />
          <spotLight position={position} target={fixtureTargets[index]} intensity={power}
            color="#ffdfb8" angle={.59} penumbra={.82} distance={5.6} />
        </group>
      ))}
      <Environment files="/models/showroom/studio.hdr" environmentIntensity={.57} />
    </>
  );
}

function ShowroomRender({
  orbitRef, onSelectPart, software, onDprChange, ...props
}: SceneProps & {
  orbitRef: MutableRefObject<ProductOrbit>;
  software: boolean;
  onDprChange: (dpr: number) => void;
}) {
  const { size } = useThree();
  const compact = size.width < 760;
  return (
    <>
      <color attach="background" args={["#c5d3dc"]} />
      <fog attach="fog" args={["#c5d3dc", 22, 62]} />
      <ShowroomLighting />
      <ShowroomWorld progressRef={props.progressRef} planarReflection={!software}>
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
          deviceTier={compact ? "mobile" : "desktop"}
        />
      </ShowroomWorld>
      <CameraRig progressRef={props.progressRef} orbitRef={orbitRef} />
      <FrameBudget compact={compact} software={software} onDprChange={onDprChange} />
      <RendererReady
        progressRef={props.progressRef}
        requestFrameRef={props.requestFrameRef}
        onAvailable={props.onAvailable}
        onLoadingProgress={props.onLoadingProgress}
      />
    </>
  );
}

export default function Scene(props: SceneProps) {
  const { progressRef, requestFrameRef, isVisible, cameraRevision, onSelectPart, onAvailable, onLoadingProgress } = props;
  const { powerOn, coolingMode, louverAngle, manualExplode, panelOverride, highlightedPart } = props;
  const assetProgress = useProgress(({ item, progress }) =>
    item.startsWith("/models/showroom/") && Number.isFinite(progress) ? progress : null
  );
  const [supported, setSupported] = useState(false);
  const [software, setSoftware] = useState(false);
  const [dpr, setDpr] = useState(1);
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
    const softwareOnly = softwareRenderer(webgl);
    setSoftware(softwareOnly);
    if (softwareOnly) setDpr(.62);
    webgl.getExtension("WEBGL_lose_context")?.loseContext();
    preloadShowroom();
    setSupported(true);
  }, [onAvailable]);
  useEffect(() => {
    orbitRef.current = { yaw: 0, pitch: 0, dragging: false, anchor: progressRef.current };
    requestFrameRef.current?.();
  }, [cameraRevision, progressRef, requestFrameRef]);
  useEffect(() => {
    if (isVisible) requestFrameRef.current?.();
  }, [isVisible, powerOn, coolingMode, louverAngle, manualExplode, panelOverride, highlightedPart, requestFrameRef]);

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
    requestFrameRef.current?.();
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
          frameloop={isVisible ? "demand" : "never"}
          camera={{ position: [0, 1.78, 9.65], fov: 42, near: .075, far: 68 }}
          dpr={dpr}
          gl={{ alpha: false, antialias: !software, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping;
            gl.outputColorSpace = SRGBColorSpace;
          }}
        >
          <Suspense fallback={null}>
            <ShowroomRender {...props} orbitRef={orbitRef} software={software} onDprChange={setDpr} onSelectPart={(part) => {
              if (!wasDragged.current && progressRef.current >= .61) onSelectPart(part);
            }} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
