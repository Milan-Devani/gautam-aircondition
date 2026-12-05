"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import LoadingScreen from "@/components/ui/LoadingScreen";

export type GalleryModelType = "split" | "cassette" | "tower";

interface ShowcaseMeshProps {
  modelType: GalleryModelType;
  dragYawRef: React.MutableRefObject<number>;
  dragPitchRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function ShowcaseACMesh({
  modelType,
  dragYawRef,
  dragPitchRef,
  reducedMotion,
}: ShowcaseMeshProps) {
  const rootRef = useRef<THREE.Group>(null!);

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const idleYaw = reducedMotion ? 0.28 : Math.sin(t * 0.45) * 0.25 + 0.22;
    const targetYaw = idleYaw + dragYawRef.current;
    const targetPitch = (modelType === "cassette" ? -0.52 : 0.08) + dragPitchRef.current;

    rootRef.current.rotation.y = THREE.MathUtils.damp(
      rootRef.current.rotation.y,
      targetYaw,
      5.5,
      dt
    );
    rootRef.current.rotation.x = THREE.MathUtils.damp(
      rootRef.current.rotation.x,
      targetPitch,
      5.5,
      dt
    );
  });

  if (modelType === "cassette") {
    return (
      <group ref={rootRef} scale={0.96} position={[0, 0.05, 0]}>
        {/* Flush Architectural 4-Way Ceiling Cassette Panel */}
        <RoundedBox args={[2.5, 0.16, 2.5]} radius={0.05} smoothness={4}>
          <meshStandardMaterial color="#f8fafc" roughness={0.28} metalness={0.08} />
        </RoundedBox>

        {/* Central Return Air Intake Grille */}
        <mesh position={[0, -0.085, 0]}>
          <boxGeometry args={[1.32, 0.02, 1.32]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.2} />
        </mesh>
        {[-0.45, -0.22, 0, 0.22, 0.45].map((z) => (
          <mesh key={z} position={[0, -0.095, z]}>
            <boxGeometry args={[1.2, 0.012, 0.04]} />
            <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.3} />
          </mesh>
        ))}

        {/* 4 Perimeter Coanda Discharge Louvers */}
        {[
          { pos: [0, -0.085, 0.96] as [number, number, number], rot: [0.22, 0, 0] as [number, number, number] },
          { pos: [0, -0.085, -0.96] as [number, number, number], rot: [-0.22, 0, 0] as [number, number, number] },
          { pos: [0.96, -0.085, 0] as [number, number, number], rot: [0, 0, -0.22] as [number, number, number], swap: true },
          { pos: [-0.96, -0.085, 0] as [number, number, number], rot: [0, 0, 0.22] as [number, number, number], swap: true },
        ].map((slot, idx) => (
          <mesh key={idx} position={slot.pos} rotation={slot.rot}>
            <boxGeometry args={slot.swap ? [0.16, 0.02, 1.56] : [1.56, 0.02, 0.16]} />
            <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.25} />
          </mesh>
        ))}
      </group>
    );
  }

  if (modelType === "tower") {
    return (
      <group ref={rootRef} scale={0.86} position={[0, -0.06, 0]}>
        {/* Freestanding Vertical Architectural Cabinet */}
        <RoundedBox args={[0.92, 2.7, 0.62]} radius={0.06} smoothness={4}>
          <meshStandardMaterial color="#f1f5f9" roughness={0.26} metalness={0.12} />
        </RoundedBox>

        {/* Sculpted Upper Air Outlet Column */}
        <mesh position={[0, 0.56, 0.305]}>
          <boxGeometry args={[0.58, 1.08, 0.04]} />
          <meshStandardMaterial color="#071b35" roughness={0.85} metalness={0.2} />
        </mesh>

        {/* Vertical Louver Blades */}
        {[-0.18, -0.06, 0.06, 0.18].map((x) => (
          <mesh key={x} position={[x, 0.56, 0.33]}>
            <boxGeometry args={[0.024, 1.0, 0.03]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.32} metalness={0.55} />
          </mesh>
        ))}

        {/* OLED Status Ring Trim */}
        <mesh position={[0, -0.15, 0.315]}>
          <boxGeometry args={[0.38, 0.024, 0.01]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.85}
            roughness={0.2}
          />
        </mesh>

        {/* Lower Plinth Intake Base */}
        <RoundedBox args={[0.98, 0.14, 0.72]} radius={0.03} smoothness={3} position={[0, -1.3, 0.02]}>
          <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
        </RoundedBox>
      </group>
    );
  }

  return (
    <group ref={rootRef} scale={0.88} position={[0, 0.04, 0]}>
      {/* Wall-Mounted Architectural Split AC */}
      <RoundedBox args={[3.2, 0.9, 0.54]} radius={0.08} smoothness={4}>
        <meshStandardMaterial color="#f8fafc" roughness={0.24} metalness={0.08} />
      </RoundedBox>
      <mesh position={[0, -0.22, 0.25]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[2.86, 0.16, 0.022]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.34} metalness={0.18} />
      </mesh>
      <mesh position={[1.18, -0.06, 0.28]}>
        <boxGeometry args={[0.18, 0.02, 0.01]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.9}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/**
 * Lazy IntersectionObserver-gated 3D viewer showcasing Split, Cassette, and Tower AC forms.
 */
export default function ProductGalleryCanvas({
  modelType,
  reducedMotion,
  isMobile,
}: {
  modelType: GalleryModelType;
  reducedMotion: boolean;
  isMobile: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const dragYawRef = useRef(0);
  const dragPitchRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      setWebGLSupported(Boolean(gl));
    } catch {
      setWebGLSupported(false);
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsVisible(entries[0].isIntersecting);
      },
      { rootMargin: "160px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    dragYawRef.current = Math.max(-0.9, Math.min(0.9, dragYawRef.current + dx * 0.006));
    dragPitchRef.current = Math.max(-0.35, Math.min(0.35, dragPitchRef.current + dy * 0.004));
  };

  const stopDrag = () => {
    isDraggingRef.current = false;
  };

  if (!webGLSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-paper-2 text-sm text-muted">
        3D format preview requires WebGL
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ touchAction: "pan-y" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerLeave={stopDrag}
      onPointerCancel={stopDrag}
      className="relative h-full w-full cursor-grab active:cursor-grabbing select-none"
    >
      <Canvas
        frameloop={isVisible ? "always" : "never"}
        dpr={isMobile ? [1, 1.35] : [1, 1.75]}
        camera={{ position: [0, 0.2, 4.4], fov: 36 }}
        gl={{ antialias: !isMobile, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.78} color="#f8fafc" />
          <directionalLight position={[4, 5, 5]} intensity={1.35} color="#f8fafc" />
          <pointLight position={[-4, 1, 3]} intensity={0.65} color="#38bdf8" />
          {!isMobile && (
            <Environment resolution={128}>
              <group rotation={[-Math.PI / 3, 0, 0]}>
                <Lightformer form="rect" intensity={2.2} position={[0, 4, -3]} scale={[8, 4, 1]} color="#f8fafc" />
              </group>
            </Environment>
          )}
          <ShowcaseACMesh
            modelType={modelType}
            dragYawRef={dragYawRef}
            dragPitchRef={dragPitchRef}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </Canvas>
      {!isVisible && <LoadingScreen progress={40} label="3D system preview" />}
    </div>
  );
}
