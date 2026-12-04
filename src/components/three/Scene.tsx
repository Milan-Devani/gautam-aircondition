"use client";

import {
  Component,
  Suspense,
  useEffect,
  useState,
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
  scrollProgress: number;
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
    <div className="relative h-full w-full overflow-hidden">
      <Image
        src="/images/showroom/hero-og.jpg"
        alt="Gautam Aircondition 3D Cooling Showcase"
        fill
        priority
        className="object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-deep-navy/70 via-deep-navy/40 to-deep-navy/85" />
    </div>
  );
}

export default function Scene({
  scrollProgress,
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
  const modelOffsetY = isMobile ? 0.4 : isTablet ? 0.46 : 0.13;
  const airflowIntensity = reducedMotion
    ? 0.45
    : Math.min(1, Math.max(0, (scrollProgress - 0.45) / 0.35));

  return (
    <WebGLErrorBoundary fallback={<WebGLFallbackVisual />}>
      <div className="relative h-full w-full">
        {!canvasReady && <LoadingScreen progress={35} />}

        <Canvas
          shadows={!isMobile}
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          camera={{ position: [0, 0.18, isMobile ? 7.4 : isTablet ? 6.8 : 6.2], fov: isMobile ? 42 : 34 }}
          gl={{
            antialias: !isMobile,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={() => setCanvasReady(true)}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.45} color="#ffffff" />
            <directionalLight
              position={[4, 6, 5]}
              intensity={1.35}
              castShadow={!isMobile}
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[-5, 2, 4]} intensity={0.85} color="#38bdf8" />
            <pointLight position={[5, -3, 3]} intensity={0.5} color="#dff5ff" />

            {/* Procedural studio reflections with zero external HDR network fetches */}
            <Environment resolution={256}>
              <group rotation={[-Math.PI / 3, 0, 0]}>
                <Lightformer
                  form="rect"
                  intensity={2.2}
                  position={[0, 4, -3]}
                  scale={[10, 4, 1]}
                  color="#ffffff"
                />
                <Lightformer
                  form="ring"
                  intensity={1.6}
                  position={[-5, 1, 2]}
                  scale={4}
                  color="#38bdf8"
                />
                <Lightformer
                  form="rect"
                  intensity={1.2}
                  position={[5, -2, 3]}
                  scale={[6, 3, 1]}
                  color="#dff5ff"
                />
              </group>
            </Environment>

            <CameraRig
              scrollProgress={scrollProgress}
              isMobile={isMobile}
              isTablet={isTablet}
              reducedMotion={reducedMotion}
            />

            <ACModel
              scrollProgress={scrollProgress}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
              onAnimationComplete={onAnimationComplete}
            />

            <Airflow
              intensity={airflowIntensity}
              originY={modelOffsetY}
              deviceTier={deviceTier}
              reducedMotion={reducedMotion}
            />

            {!isMobile && (
              <ContactShadows
                position={[0, -1.25, 0]}
                opacity={0.32}
                scale={8}
                blur={2.4}
                far={4}
                color="#071b35"
              />
            )}
          </Suspense>
        </Canvas>

        <CanvasProgressOverlay />
      </div>
    </WebGLErrorBoundary>
  );
}
