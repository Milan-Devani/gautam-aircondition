"use client";

import type { MutableRefObject } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

interface ACPanelsProps {
  frontPanelPivotRef: MutableRefObject<THREE.Group>;
  flapPivotRef: MutableRefObject<THREE.Group>;
  louverPivotRef: MutableRefObject<THREE.Group>;
  ledMaterialRef: MutableRefObject<THREE.MeshStandardMaterial>;
}

/**
 * Independently pivoted exterior front service panel, bottom air-deflector flap,
 * and internal directional louver with top-edge hinge geometry.
 */
export default function ACPanels({
  frontPanelPivotRef,
  flapPivotRef,
  louverPivotRef,
  ledMaterialRef,
}: ACPanelsProps) {
  return (
    <>
      {/* Front decorative service panel — hinged cleanly along its TOP edge */}
      <group ref={frontPanelPivotRef} position={[0, 0.41, 0.325]}>
        <group position={[0, -0.28, 0.02]}>
          <RoundedBox args={[3.36, 0.56, 0.045]} radius={0.02} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial
              color="#f8fafc"
              roughness={0.22}
              metalness={0.08}
            />
          </RoundedBox>

          {/* Brushed metallic accent line across lower edge of front panel */}
          <mesh position={[0, -0.23, 0.024]}>
            <boxGeometry args={[3.18, 0.016, 0.006]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Minimalist LED status indicator */}
          <mesh position={[1.32, -0.15, 0.025]}>
            <boxGeometry args={[0.16, 0.022, 0.008]} />
            <meshStandardMaterial
              ref={ledMaterialRef}
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={0.8}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Main lower discharge flap — hinged along its UPPER/REAR edge */}
      <group ref={flapPivotRef} position={[0, -0.2, 0.31]}>
        <group position={[0, -0.095, 0.015]}>
          <RoundedBox args={[2.96, 0.19, 0.028]} radius={0.012} smoothness={4} castShadow>
            <meshStandardMaterial
              color="#f1f5f9"
              roughness={0.25}
              metalness={0.12}
            />
          </RoundedBox>
          {/* Inner silver micro-lip */}
          <mesh position={[0, -0.08, 0.01]}>
            <boxGeometry args={[2.86, 0.01, 0.01]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* Secondary internal airflow guide louver */}
      <group ref={louverPivotRef} position={[0, -0.26, 0.25]} rotation={[0.32, 0, 0]}>
        <mesh position={[0, -0.04, 0.02]}>
          <boxGeometry args={[2.82, 0.07, 0.016]} />
          <meshStandardMaterial color="#dbeafe" metalness={0.35} roughness={0.35} />
        </mesh>
      </group>
    </>
  );
}
