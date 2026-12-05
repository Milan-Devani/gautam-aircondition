"use client";

import type { MutableRefObject } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export interface ACPanelControls {
  frontPanelPivot: THREE.Group | null;
  mainWingPivot: THREE.Group | null;
  upperWingPivot: THREE.Group | null;
  lowerWingPivot: THREE.Group | null;
  verticalVanesGroup: THREE.Group | null;
  ledMaterial: THREE.MeshStandardMaterial | null;
}

interface ACPanelsProps {
  controlsRef: MutableRefObject<ACPanelControls>;
}

const VANE_OFFSETS = [-1.14, -0.76, -0.38, 0, 0.38, 0.76, 1.14];

/**
 * Multi-stage architectural front panel, three individually pivoted horizontal
 * air-direction louvers/wings, and a 7-fin internal vertical vane rack.
 */
export default function ACPanels({ controlsRef }: ACPanelsProps) {
  return (
    <>
      {/* Front decorative service panel — hinged smoothly along its top edge */}
      <group
        ref={(el) => {
          controlsRef.current.frontPanelPivot = el;
        }}
        position={[0, 0.42, 0.328]}
      >
        <group position={[0, -0.275, 0.02]}>
          <RoundedBox
            args={[3.38, 0.55, 0.044]}
            radius={0.022}
            smoothness={4}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color="#f8fafc"
              roughness={0.2}
              metalness={0.06}
            />
          </RoundedBox>

          {/* Subtle brushed aluminum lower reveal trim */}
          <mesh position={[0, -0.235, 0.024]}>
            <boxGeometry args={[3.22, 0.014, 0.006]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.85}
              roughness={0.22}
            />
          </mesh>

          {/* Top shadow-seam line */}
          <mesh position={[0, 0.252, 0.023]}>
            <boxGeometry args={[3.28, 0.008, 0.005]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.4}
              roughness={0.35}
            />
          </mesh>

          {/* Recessed OLED cool status indicator bar */}
          <mesh position={[1.28, -0.155, 0.024]}>
            <boxGeometry args={[0.19, 0.02, 0.006]} />
            <meshStandardMaterial
              ref={(el) => {
                controlsRef.current.ledMaterial = el;
              }}
              color="#0284c7"
              emissive="#38bdf8"
              emissiveIntensity={0.65}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Internal horizontal vertical-swing vane rack inside air throat */}
      <group
        ref={(el) => {
          controlsRef.current.verticalVanesGroup = el;
        }}
        position={[0, -0.22, 0.2]}
      >
        {VANE_OFFSETS.map((xPos) => (
          <mesh key={xPos} position={[xPos, 0, 0.02]}>
            <boxGeometry args={[0.016, 0.11, 0.065]} />
            <meshStandardMaterial
              color="#64748b"
              metalness={0.55}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>

      {/* Wing 1: Outer primary discharge louver (seals mouth at rest) */}
      <group
        ref={(el) => {
          controlsRef.current.mainWingPivot = el;
        }}
        position={[0, -0.185, 0.312]}
      >
        <group position={[0, -0.095, 0.014]}>
          <RoundedBox
            args={[3.04, 0.185, 0.024]}
            radius={0.01}
            smoothness={4}
            castShadow
          >
            <meshStandardMaterial
              color="#f1f5f9"
              roughness={0.42}
              metalness={0.06}
            />
          </RoundedBox>
          <mesh position={[0, -0.082, 0.011]}>
            <boxGeometry args={[2.94, 0.008, 0.008]} />
            <meshStandardMaterial
              color="#94a3b8"
              metalness={0.78}
              roughness={0.22}
            />
          </mesh>
        </group>
      </group>

      {/* Wing 2: Upper Coanda diffuser louver */}
      <group
        ref={(el) => {
          controlsRef.current.upperWingPivot = el;
        }}
        position={[0, -0.22, 0.285]}
      >
        <group position={[0, -0.055, 0.015]}>
          <RoundedBox
            args={[2.94, 0.105, 0.016]}
            radius={0.007}
            smoothness={3}
          >
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.42}
              metalness={0.14}
            />
          </RoundedBox>
        </group>
      </group>

      {/* Wing 3: Lower wide-throw air-guide louver */}
      <group
        ref={(el) => {
          controlsRef.current.lowerWingPivot = el;
        }}
        position={[0, -0.275, 0.258]}
      >
        <group position={[0, -0.042, 0.018]}>
          <RoundedBox
            args={[2.86, 0.075, 0.014]}
            radius={0.006}
            smoothness={3}
          >
            <meshStandardMaterial
              color="#dbeafe"
              roughness={0.44}
              metalness={0.18}
            />
          </RoundedBox>
        </group>
      </group>
    </>
  );
}
