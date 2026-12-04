"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ACFanProps {
  spinIntensity: number;
  reducedMotion?: boolean;
}

/**
 * Horizontal cross-flow blower wheel mounted inside the AC air outlet plenum.
 * Rotates smoothly around its lengthwise X axis as scroll activates Stage 3+.
 */
export default function ACFan({ spinIntensity, reducedMotion = false }: ACFanProps) {
  const rotorRef = useRef<THREE.Group>(null!);

  const bladeAngles = useMemo(() => {
    const count = 12;
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
  }, []);

  const ringOffsets = useMemo(() => [-1.1, -0.55, 0, 0.55, 1.1], []);

  useFrame((_, delta) => {
    if (!rotorRef.current || reducedMotion) return;
    // Gentle idle turn when closed, brisk smooth spin when active
    const baseSpeed = 0.6 + spinIntensity * 7.5;
    rotorRef.current.rotation.x += Math.min(delta, 0.05) * baseSpeed;
  });

  return (
    <group position={[0, -0.2, 0.14]}>
      <group ref={rotorRef}>
        {/* Central drive shaft aligned along X axis */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 2.55, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
        </mesh>

        {/* Cross-flow drum core */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.075, 2.42, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
        </mesh>

        {/* Structural support rings along blower width */}
        {ringOffsets.map((xPos, idx) => (
          <mesh key={idx} position={[xPos, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.108, 0.108, 0.018, 24]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}

        {/* Angled blower blades running horizontally across the drum */}
        {bladeAngles.map((angle, idx) => {
          const radius = 0.095;
          const y = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          return (
            <mesh
              key={idx}
              position={[0, y, z]}
              rotation={[-angle + 0.35, 0, 0]}
            >
              <boxGeometry args={[2.38, 0.024, 0.008]} />
              <meshStandardMaterial
                color="#94a3b8"
                metalness={0.75}
                roughness={0.28}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
