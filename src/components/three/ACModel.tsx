"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { gsap } from "gsap";
import * as THREE from "three";
import ACFan from "@/components/three/ACFan";
import ACPanels from "@/components/three/ACPanels";

interface ACModelProps {
  scrollProgress: number;
  deviceTier?: "mobile" | "tablet" | "desktop";
  reducedMotion?: boolean;
  onAnimationComplete?: () => void;
}

export default function ACModel({
  scrollProgress,
  deviceTier = "desktop",
  reducedMotion = false,
  onAnimationComplete,
}: ACModelProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const frontPanelPivotRef = useRef<THREE.Group>(null!);
  const flapPivotRef = useRef<THREE.Group>(null!);
  const louverPivotRef = useRef<THREE.Group>(null!);
  const ledMaterialRef = useRef<THREE.MeshStandardMaterial>(null!);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasCompletedRef = useRef(false);
  const modelScale = deviceTier === "mobile" ? 0.52 : deviceTier === "tablet" ? 0.72 : 0.9;
  const modelOffsetY = deviceTier === "mobile" ? 0.4 : deviceTier === "tablet" ? 0.46 : 0.13;

  // Precompute metallic evaporator fin positions inside the upper internal cavity
  const coilFinXs = useMemo(() => {
    const count = 28;
    return Array.from({ length: count }, (_, i) => -1.32 + (i / (count - 1)) * 2.64);
  }, []);

  const topIntakeSlats = useMemo(() => {
    const count = 6;
    return Array.from({ length: count }, (_, i) => -0.14 + i * 0.055);
  }, []);

  useEffect(() => {
    if (
      !groupRef.current ||
      !frontPanelPivotRef.current ||
      !flapPivotRef.current ||
      !louverPivotRef.current ||
      !ledMaterialRef.current
    ) {
      return;
    }

    groupRef.current.visible = true;
    groupRef.current.scale.setScalar(modelScale);
    groupRef.current.position.set(0, modelOffsetY, 0);
    groupRef.current.rotation.set(0.06, -0.18, 0);
    frontPanelPivotRef.current.rotation.set(0, 0, 0);
    flapPivotRef.current.rotation.set(0, 0, 0);
    louverPivotRef.current.rotation.set(0.32, 0, 0);
    ledMaterialRef.current.emissiveIntensity = 0.7;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.inOut" },
      });

      // Stage 1 (0.00 - 0.20): Closed sleek AC unit settles square and rises subtly
      timeline.to(
        groupRef.current.rotation,
        {
          x: 0.08,
          y: -0.06,
          duration: 0.2,
          ease: "power2.out",
        },
        0
      );
      timeline.to(
        groupRef.current.scale,
        {
          x: modelScale * 1.03,
          y: modelScale * 1.03,
          z: modelScale * 1.03,
          duration: 0.2,
          ease: "power2.out",
        },
        0
      );

      // Stage 2 (0.20 - 0.48): Front panel & discharge flap open smoothly around top pivots
      timeline.to(
        frontPanelPivotRef.current.rotation,
        {
          x: -Math.PI * 0.36,
          duration: 0.28,
          ease: "power3.inOut",
        },
        0.2
      );
      timeline.to(
        flapPivotRef.current.rotation,
        {
          x: -Math.PI * 0.44,
          duration: 0.26,
          ease: "power3.inOut",
        },
        0.22
      );
      timeline.to(
        ledMaterialRef.current,
        {
          emissiveIntensity: 2.2,
          duration: 0.25,
        },
        0.2
      );

      // Stage 3 (0.45 - 0.72): Internal louvers articulate open & chassis tilts subtly toward viewer
      timeline.to(
        louverPivotRef.current.rotation,
        {
          x: -0.24,
          duration: 0.24,
          ease: "power2.out",
        },
        0.44
      );
      timeline.to(
        groupRef.current.rotation,
        {
          x: 0.14,
          y: 0.08,
          duration: 0.28,
        },
        0.44
      );

      // Stage 4 & 5 (0.72 - 1.00): Unit rises softly as airflow streams below toward next section
      timeline.to(
        groupRef.current.position,
        {
          y: modelOffsetY + 0.18,
          duration: 0.28,
          ease: "power2.out",
        },
        0.72
      );
      timeline.to(
        groupRef.current.rotation,
        {
          x: 0.1,
          y: 0,
          duration: 0.28,
          ease: "power2.out",
        },
        0.72
      );

      timelineRef.current = timeline;
    });

    return () => {
      timelineRef.current = null;
      ctx.revert();
    };
  }, [modelOffsetY, modelScale]);

  useEffect(() => {
    const timeline = timelineRef.current;
    if (!timeline) return;

    const targetProgress = reducedMotion
      ? 0.58
      : Math.min(Math.max(scrollProgress, 0), 1);

    timeline.progress(targetProgress);

    if (targetProgress >= 0.98) {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onAnimationComplete?.();
      }
    } else {
      hasCompletedRef.current = false;
    }
  }, [scrollProgress, reducedMotion, onAnimationComplete]);

  // Subtle atmospheric float only when motion is enabled
  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.z = Math.sin(t * 0.9) * 0.03;
  });

  // Spin cross-flow blower wheel faster once Stage 3 activates
  const fanIntensity = reducedMotion
    ? 0.35
    : Math.min(1, Math.max(0, (scrollProgress - 0.32) / 0.35));

  return (
    <group
      ref={groupRef}
      position={[0, modelOffsetY, 0]}
      scale={modelScale}
    >
      {/* Main Back Chassis Shell */}
      <RoundedBox
        args={[3.4, 0.94, 0.56]}
        radius={0.08}
        smoothness={5}
        position={[0, 0.02, 0.02]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#f1f5f9" roughness={0.28} metalness={0.08} />
      </RoundedBox>

      {/* Rear Wall Mounting Plate */}
      <mesh position={[0, 0.02, -0.26]} receiveShadow>
        <boxGeometry args={[3.1, 0.78, 0.04]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* Side Metallic Trim Caps */}
      <RoundedBox
        args={[0.05, 0.88, 0.54]}
        radius={0.02}
        smoothness={3}
        position={[-1.69, 0.02, 0.02]}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.45} />
      </RoundedBox>
      <RoundedBox
        args={[0.05, 0.88, 0.54]}
        radius={0.02}
        smoothness={3}
        position={[1.69, 0.02, 0.02]}
      >
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.45} />
      </RoundedBox>

      {/* Top Air Intake Slats */}
      <group position={[0, 0.495, 0.02]}>
        {topIntakeSlats.map((zPos, idx) => (
          <mesh key={idx} position={[0, 0, zPos]}>
            <boxGeometry args={[3.08, 0.015, 0.022]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Dark Recessed Evaporator & Outlet Plenum */}
      <mesh position={[0, 0.14, 0.25]}>
        <boxGeometry args={[3.04, 0.46, 0.14]} />
        <meshStandardMaterial color="#071b35" roughness={0.85} metalness={0.2} />
      </mesh>
      <mesh position={[0, -0.22, 0.2]}>
        <boxGeometry args={[2.98, 0.24, 0.24]} />
        <meshStandardMaterial color="#051326" roughness={0.9} metalness={0.15} />
      </mesh>

      {/* Evaporator Heat-Exchanger Cooling Fins (visible when front panel opens) */}
      <group position={[0, 0.15, 0.27]}>
        {coilFinXs.map((xPos, idx) => (
          <mesh key={idx} position={[xPos, 0, 0]}>
            <boxGeometry args={[0.014, 0.36, 0.09]} />
            <meshStandardMaterial
              color="#93c5fd"
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
        ))}
        {/* Horizontal copper & aluminum manifold tubes */}
        <mesh position={[0, 0.11, 0.035]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 12]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.02, 0.045]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 12]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.14, 0.035]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 12]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.25} metalness={0.65} roughness={0.25} />
        </mesh>
      </group>

      {/* Internal Cross-Flow Blower Fan */}
      <ACFan spinIntensity={fanIntensity} reducedMotion={reducedMotion} />

      {/* Independently Pivoted Front Panel, Lower Flap & Louvers */}
      <ACPanels
        frontPanelPivotRef={frontPanelPivotRef}
        flapPivotRef={flapPivotRef}
        louverPivotRef={louverPivotRef}
        ledMaterialRef={ledMaterialRef}
      />

      {/* Subtle internal cool ambient illumination inside air outlet */}
      <pointLight
        position={[0, -0.18, 0.38]}
        color="#38bdf8"
        intensity={0.4 + fanIntensity * 1.4}
        distance={2.8}
      />
    </group>
  );
}
