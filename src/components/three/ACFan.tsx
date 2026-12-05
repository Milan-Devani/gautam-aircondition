"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ACFanProps {
  progressRef: MutableRefObject<number>;
  reducedMotion?: boolean;
}

/**
 * Horizontal cross-flow blower wheel mounted inside the AC air outlet plenum.
 * Reads scroll progress via ref inside useFrame to avoid React re-renders.
 */
export default function ACFan({
  progressRef,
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
      }),
    []
  );

  useEffect(() => {
    return () => {
      sharedBladeGeo.dispose();
      sharedBladeMat.dispose();
      sharedRingGeo.dispose();
      sharedRingMat.dispose();
    };
  }, [sharedBladeGeo, sharedBladeMat, sharedRingGeo, sharedRingMat]);

  useFrame((_, delta) => {
    if (!rotorRef.current || reducedMotion) return;
    const p = Math.min(1, Math.max(0, progressRef.current));
    const spinIntensity = Math.min(1, Math.max(0, (p - 0.3) / 0.38));
    const speed = 0.45 + spinIntensity * 8.2;
    rotorRef.current.rotation.x += Math.min(delta, 0.05) * speed;
  });

  return (
    <group position={[0, -0.2, 0.14]}>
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
