"use client";

import {
  Component,
  Suspense,
  useEffect,
  useState,
  type MutableRefObject,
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
import Airflow from "@/components/three/Airflow";
import CameraRig from "@/components/three/CameraRig";
import LoadingScreen from "@/components/ui/LoadingScreen";

interface SceneProps {
  progressRef: MutableRefObject<number>;
  isVisible: boolean;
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
  deviceTier,
  reducedMotion = false,
  onAnimationComplete,
}: SceneProps) {
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);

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

  return (
    <WebGLErrorBoundary fallback={<WebGLFallbackVisual />}>
      <div className="relative h-full w-full">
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
            <ambientLight intensity={0.7} color="#ffffff" />
            <directionalLight
              position={[4, 6, 5]}
              intensity={1.35}
              castShadow={deviceTier === "desktop"}
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[-5, 2, 4]} intensity={0.7} color="#0ea5e9" />
            <pointLight position={[5, -2, 3]} intensity={0.45} color="#bae6fd" />

            {!isMobile && (
              <Environment resolution={128}>
                <group rotation={[-Math.PI / 3, 0, 0]}>
                  <Lightformer
                    form="rect"
                    intensity={2.4}
                    position={[0, 4, -3]}
                    scale={[10, 4, 1]}
                    color="#ffffff"
                  />
                  <Lightformer
                    form="ring"
                    intensity={1.4}
                    position={[-5, 1, 2]}
                    scale={4}
                    color="#38bdf8"
                  />
                  <Lightformer
                    form="rect"
                    intensity={1.1}
                    position={[5, -2, 3]}
                    scale={[6, 3, 1]}
                    color="#e0f2fe"
                  />
                </group>
              </Environment>
            )}

            <CameraRig
              progressRef={progressRef}
              isMobile={isMobile}
              isTablet={isTablet}
              reducedMotion={reducedMotion}
            />

            <ACModel
              progressRef={progressRef}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
              onAnimationComplete={onAnimationComplete}
            />

            <Airflow
              progressRef={progressRef}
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
