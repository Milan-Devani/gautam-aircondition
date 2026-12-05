"use client";

import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  useProgress,
} from "@react-three/drei";
import ACModel from "@/components/three/ACModel";
import Airflow, { type ACLouverAngle } from "@/components/three/Airflow";
import CameraRig from "@/components/three/CameraRig";
import LoadingScreen from "@/components/ui/LoadingScreen";
import type { ACCoolingMode } from "@/components/three/ACFan";
import type { ACPartId } from "@/components/three/ACFilters";

interface SceneProps {
  progressRef: MutableRefObject<number>;
  isVisible: boolean;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  highlightedPart: ACPartId | null;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
  deviceTier: "mobile" | "tablet" | "desktop";
  reducedMotion?: boolean;
  onAnimationComplete?: () => void;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CanvasProgressOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return <LoadingScreen progress={progress} />;
}

function WebGLFallbackVisual() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-paper-2">
      <Image
        src="/images/ac/split-ac.jpg"
        alt="Gautam Aircondition wall-mounted split AC showcase"
        fill
        priority
        className="object-cover"
      />
    </div>
  );
}

export default function Scene({
  progressRef,
  isVisible,
  powerOn,
  coolingMode,
  louverAngle,
  manualExplode,
  highlightedPart,
  onHoverPart,
  onSelectPart,
  deviceTier,
  reducedMotion = false,
  onAnimationComplete,
}: SceneProps) {
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);

  const dragOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      setWebGLSupported(Boolean(gl));
    } catch {
      setWebGLSupported(false);
    }
  }, []);

  if (!webGLSupported) {
    return <WebGLFallbackVisual />;
  }

  const isMobile = deviceTier === "mobile";
  const isTablet = deviceTier === "tablet";

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    dragOffsetRef.current.yaw = Math.min(
      0.48,
      Math.max(-0.48, dragOffsetRef.current.yaw - dx * 0.0022)
    );
    dragOffsetRef.current.pitch = Math.min(
      0.22,
      Math.max(-0.22, dragOffsetRef.current.pitch + dy * 0.0018)
    );
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <WebGLErrorBoundary fallback={<WebGLFallbackVisual />}>
      <div
        className="relative h-full w-full select-none cursor-grab active:cursor-grabbing"
        style={{ touchAction: "pan-y" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {!canvasReady && <LoadingScreen progress={35} />}

        <Canvas
          frameloop={isVisible ? "always" : "never"}
          shadows={deviceTier === "desktop"}
          dpr={isMobile ? [1, 1.35] : [1, 1.85]}
          camera={{
            position: [0, 0.14, isMobile ? 4.65 : isTablet ? 4.5 : 4.45],
            fov: isMobile ? 40 : 34,
          }}
          gl={{
            antialias: !isMobile,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={() => setCanvasReady(true)}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.72} color="#f8fafc" />
            <directionalLight
              position={[4, 6, 5]}
              intensity={1.4}
              color="#f8fafc"
              castShadow={deviceTier === "desktop"}
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[-5, 2, 4]} intensity={0.78} color="#0ea5e9" />
            <pointLight position={[5, -2, 3]} intensity={0.5} color="#bae6fd" />

            {!isMobile && (
              <Environment resolution={128}>
                <group rotation={[-Math.PI / 3, 0, 0]}>
                  <Lightformer
                    form="rect"
                    intensity={2.4}
                    position={[0, 4, -3]}
                    scale={[10, 4, 1]}
                    color="#f8fafc"
                  />
                  <Lightformer
                    form="ring"
                    intensity={1.5}
                    position={[-5, 1, 2]}
                    scale={4}
                    color="#38bdf8"
                  />
                  <Lightformer
                    form="rect"
                    intensity={1.15}
                    position={[5, -2, 3]}
                    scale={[6, 3, 1]}
                    color="#e0f2fe"
                  />
                </group>
              </Environment>
            )}

            <CameraRig
              progressRef={progressRef}
              dragOffsetRef={dragOffsetRef}
              isMobile={isMobile}
              isTablet={isTablet}
              reducedMotion={reducedMotion}
            />

            <ACModel
              progressRef={progressRef}
              powerOn={powerOn}
              coolingMode={coolingMode}
              louverAngle={louverAngle}
              manualExplode={manualExplode}
              highlightedPart={highlightedPart}
              onHoverPart={onHoverPart}
              onSelectPart={onSelectPart}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
              onAnimationComplete={onAnimationComplete}
            />

            <Airflow
              progressRef={progressRef}
              powerOn={powerOn}
              coolingMode={coolingMode}
              louverAngle={louverAngle}
              manualExplode={manualExplode}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
            />

            {!isMobile && (
              <ContactShadows
                position={[0, -1.2, 0]}
                opacity={0.22}
                scale={8}
                blur={2.2}
                far={4}
                color="#0c2b52"
              />
            )}
          </Suspense>
        </Canvas>

        <CanvasProgressOverlay />
      </div>
    </WebGLErrorBoundary>
  );
}
