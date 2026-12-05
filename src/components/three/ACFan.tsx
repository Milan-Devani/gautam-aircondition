"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ACPartId } from "@/components/three/ACFilters";

export type ACCoolingMode = "quiet" | "cool" | "turbo";

interface ACFanProps {
  fanExplodeGroupRef: MutableRefObject<THREE.Group | null>;
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  isHighlighted: boolean;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
  reducedMotion?: boolean;
}

const MODE_RPM_MULTIPLIER: Record<ACCoolingMode, number> = {
  quiet: 0.45,
  cool: 1.0,
  turbo: 1.65,
};

/**
 * Horizontal cross-flow blower wheel inside the air outlet plenum.
 * Supports RPM scaling by cooling mode, exploded separation, and hover/click inspection.
 */
export default function ACFan({
  fanExplodeGroupRef,
  progressRef,
  powerOn,
  coolingMode,
  isHighlighted,
  onHoverPart,
  onSelectPart,
  reducedMotion = false,
}: ACFanProps) {
  const rotorRef = useRef<THREE.Group>(null!);

  const bladeAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    []
  );

  const ringOffsets = useMemo(() => [-1.1, -0.55, 0, 0.55, 1.1], []);

  const sharedBladeGeo = useMemo(() => new THREE.BoxGeometry(2.38, 0.024, 0.008), []);
  const sharedBladeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#94a3b8",
        metalness: 0.75,
        roughness: 0.28,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
    []
  );
  const sharedRingGeo = useMemo(
    () => new THREE.CylinderGeometry(0.108, 0.108, 0.018, 20),
    []
  );
  const sharedRingMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#475569",
        metalness: 0.7,
        roughness: 0.3,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
    []
  );

  useEffect(() => {
    sharedBladeMat.emissiveIntensity = isHighlighted ? 0.45 : 0;
    sharedRingMat.emissiveIntensity = isHighlighted ? 0.45 : 0;
  }, [isHighlighted, sharedBladeMat, sharedRingMat]);

  useEffect(() => {
    return () => {
      sharedBladeGeo.dispose();
      sharedBladeMat.dispose();
      sharedRingGeo.dispose();
      sharedRingMat.dispose();
    };
  }, [sharedBladeGeo, sharedBladeMat, sharedRingGeo, sharedRingMat]);

  useFrame((_, delta) => {
    if (!rotorRef.current || reducedMotion || !powerOn) return;
    const p = Math.min(1, Math.max(0, progressRef.current));
    const scrollSpin = Math.min(1, Math.max(0, (p - 0.22) / 0.3));
    const modeScale = MODE_RPM_MULTIPLIER[coolingMode];
    const speed = (0.35 + scrollSpin * 7.8) * modeScale;
    rotorRef.current.rotation.x += Math.min(delta, 0.05) * speed;
  });

  return (
    <group
      ref={(el) => {
        fanExplodeGroupRef.current = el;
      }}
      position={[0, -0.2, 0.14]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHoverPart("blower");
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHoverPart(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelectPart("blower");
      }}
    >
      <group ref={rotorRef}>
        {/* Central drive shaft */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 2.55, 14]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Cross-flow drum core */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.075, 2.42, 20]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
        </mesh>

        {/* Structural support rings */}
        {ringOffsets.map((xPos, idx) => (
          <mesh
            key={idx}
            geometry={sharedRingGeo}
            material={sharedRingMat}
            position={[xPos, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
          />
        ))}

        {/* Angled blower blades */}
        {bladeAngles.map((angle, idx) => {
          const radius = 0.095;
          return (
            <mesh
              key={idx}
              geometry={sharedBladeGeo}
              material={sharedBladeMat}
              position={[0, Math.cos(angle) * radius, Math.sin(angle) * radius]}
              rotation={[-angle + 0.35, 0, 0]}
            />
          );
        })}
      </group>
    </group>
  );
}
