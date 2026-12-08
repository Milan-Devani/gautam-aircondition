"use client";

import { Component, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { RotateCcw, RotateCw } from "lucide-react";
import { ACESFilmicToneMapping } from "three";
import { CassetteUnit, PackageUnit, SplitUnit } from "./GalleryModels";

export type GalleryModelType = "split" | "cassette" | "package";

const models = {
  split: { Component: SplitUnit, yaw: 0.34, pitch: -0.08, scale: 0.96, shadow: [2.1, 0.47] },
  cassette: { Component: CassetteUnit, yaw: -0.47, pitch: -0.58, scale: 0.98, shadow: [1.8, 1.1] },
  package: { Component: PackageUnit, yaw: -0.46, pitch: -0.1, scale: 1.03, shadow: [1.15, 0.78] },
} as const;

class PreviewBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function StudioView({
  modelType, yaw, pitch, onReady, onUnavailable,
}: {
  modelType: GalleryModelType;
  yaw: number;
  pitch: number;
  onReady: () => void;
  onUnavailable: () => void;
}) {
  const { Component: Unit, scale, shadow } = models[modelType];
  const { gl, size, camera, invalidate } = useThree();
  const rendered = useRef(false);

  useEffect(() => {
    camera.zoom = Math.min(size.width / 4.25, size.height / 3.84);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, size.width, size.height]);

  useEffect(() => {
    gl.domElement.addEventListener("webglcontextlost", onUnavailable);
    return () => gl.domElement.removeEventListener("webglcontextlost", onUnavailable);
  }, [gl, onUnavailable]);

  useFrame(() => {
    if (rendered.current) return;
    rendered.current = true;
    onReady();
  });

  return (
    <>
      <Environment resolution={128}>
        <Lightformer form="rect" color="#fff7ee" intensity={2.4} position={[-3.5, 5, 4]} target={[0, 0, 0]} scale={[5, 7, 1]} />
        <Lightformer form="rect" color="#f1f6ff" intensity={1.7} position={[4, 2, 1]} target={[0, 0, 0]} scale={[3, 5, 1]} />
        <Lightformer form="rect" color="#ffffff" intensity={2.2} position={[0, 4, -4]} target={[0, 0, 0]} scale={[5, 3, 1]} />
      </Environment>
      <hemisphereLight args={["#ffffff", "#b7bdc3", 1.1]} />
      <directionalLight position={[-3, 5, 6]} intensity={1.25} color="#fff9f1" />
      <group rotation={[pitch, yaw, 0]} scale={scale}>
        <Unit />
      </group>
      <mesh position={[0, -1.45, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[shadow[0] * 2, shadow[1] * 2]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`
            varying vec2 shadowUv;
            void main() {
              shadowUv = uv * 2.0 - 1.0;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec2 shadowUv;
            void main() {
              float fade = 1.0 - smoothstep(0.02, 1.0, length(shadowUv));
              gl_FragColor = vec4(0.21, 0.24, 0.28, (fade * fade) * 0.26);
            }
          `}
        />
      </mesh>
    </>
  );
}

export default function ProductGalleryCanvas(
  { modelType, fallback, label }: { modelType: GalleryModelType; fallback: ReactNode; label: string }
) {
  const container = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const [inRange, setInRange] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rotation, setRotation] = useState({ yaw: 0, pitch: 0 });
  const { yaw, pitch } = models[modelType];
  const unavailable = useRef(() => setFailed(true)).current;
  const markReady = useRef(() => setReady(true)).current;
  const interactive = ready && !failed;

  useEffect(() => {
    setRotation({ yaw: 0, pitch: 0 });
  }, [modelType]);

  useEffect(() => {
    const element = container.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setInRange(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setInRange(true);
      observer.disconnect();
    }, { rootMargin: "160px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function beginDrag(event: PointerEvent<HTMLDivElement>) {
    if (!interactive || !event.isPrimary || event.button !== 0) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    pointer.current = { id: start.id, x: event.clientX, y: event.clientY };
    setRotation((current) => ({
      yaw: current.yaw + dx * 0.009,
      pitch: Math.max(-0.62, Math.min(0.75, current.pitch + dy * 0.007)),
    }));
  }

  function stopDrag(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current?.id === event.pointerId) pointer.current = null;
  }

  function turn(amount: number) {
    setRotation((current) => ({ ...current, yaw: current.yaw + amount }));
  }

  return (
    <div ref={container} data-gallery-mode={interactive ? "3d" : "photo"} className="absolute inset-0 bg-paper">
      {!interactive && fallback}
      {inRange && !failed && (
        <div
          className={`absolute inset-0 select-none ${interactive ? "cursor-grab active:cursor-grabbing" : "invisible"}`}
          style={{ touchAction: "pan-y" }}
          onPointerDown={beginDrag}
          onPointerMove={moveDrag}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          onLostPointerCapture={stopDrag}
          role="img"
          aria-label={`3D model of ${label}`}
        >
          <PreviewBoundary onUnavailable={unavailable}>
            <Canvas
              orthographic
              frameloop="demand"
              dpr={[1, 1.5]}
              camera={{ position: [0, 1.05, 8], near: 0.1, far: 30 }}
              gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.14 }}
            >
              <StudioView
                modelType={modelType}
                yaw={yaw + rotation.yaw}
                pitch={pitch + rotation.pitch}
                onReady={markReady}
                onUnavailable={unavailable}
              />
            </Canvas>
          </PreviewBoundary>
        </div>
      )}
      {interactive && (
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 sm:inset-x-4">
          <span className="text-xs text-muted">Drag to rotate</span>
          <div role="group" aria-label="Rotate the AC model" className="flex items-center divide-x divide-rule rounded-control border border-rule bg-plate">
            <button aria-label="Rotate left" type="button" onClick={() => turn(-Math.PI / 6)} className="grid h-11 w-11 place-items-center hover:bg-paper-2">
              <RotateCcw aria-hidden="true" size={16} />
            </button>
            <button type="button" onClick={() => setRotation({ yaw: 0, pitch: 0 })} className="min-h-11 px-2.5 text-xs font-medium hover:bg-paper-2">Reset view</button>
            <button aria-label="Rotate right" type="button" onClick={() => turn(Math.PI / 6)} className="grid h-11 w-11 place-items-center hover:bg-paper-2">
              <RotateCw aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
