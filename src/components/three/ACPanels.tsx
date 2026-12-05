"use client";

import { useEffect, useMemo, type MutableRefObject } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { ACPartId } from "@/components/three/ACFilters";

export interface ACPanelControls {
  coverExplodeGroup: THREE.Group | null;
  frontPanelPivot: THREE.Group | null;
  louversExplodeGroup: THREE.Group | null;
  mainWingPivot: THREE.Group | null;
  upperWingPivot: THREE.Group | null;
  lowerWingPivot: THREE.Group | null;
  verticalVanesGroup: THREE.Group | null;
  ledMaterial: THREE.MeshStandardMaterial | null;
}

interface ACPanelsProps {
  controlsRef: MutableRefObject<ACPanelControls>;
  highlightedPart: ACPartId | null;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
}

const VANE_OFFSETS = [-1.14, -0.76, -0.38, 0, 0.38, 0.76, 1.14];

/**
 * Multi-stage architectural front panel, three individually pivoted horizontal
 * air-direction louvers/wings, and 7-fin vertical vane rack with interactive
 * hover highlighting, click-to-inspect events, and exploded-view grouping.
 */
export default function ACPanels({
  controlsRef,
  highlightedPart,
  onHoverPart,
  onSelectPart,
}: ACPanelsProps) {
  const { coverMat, mainWingMat, upperWingMat, lowerWingMat } = useMemo(() => {
    return {
      coverMat: new THREE.MeshStandardMaterial({
        color: "#f8fafc",
        roughness: 0.22,
        metalness: 0.07,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
      mainWingMat: new THREE.MeshStandardMaterial({
        color: "#f1f5f9",
        roughness: 0.42,
        metalness: 0.06,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
      upperWingMat: new THREE.MeshStandardMaterial({
        color: "#e2e8f0",
        roughness: 0.42,
        metalness: 0.14,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
      lowerWingMat: new THREE.MeshStandardMaterial({
        color: "#dbeafe",
        roughness: 0.44,
        metalness: 0.18,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
    };
  }, []);

  useEffect(() => {
    coverMat.emissiveIntensity = highlightedPart === "cover" ? 0.28 : 0;
    const louverActive = highlightedPart === "louvers";
    mainWingMat.emissiveIntensity = louverActive ? 0.3 : 0;
    upperWingMat.emissiveIntensity = louverActive ? 0.3 : 0;
    lowerWingMat.emissiveIntensity = louverActive ? 0.3 : 0;
  }, [highlightedPart, coverMat, mainWingMat, upperWingMat, lowerWingMat]);

  useEffect(() => {
    return () => {
      coverMat.dispose();
      mainWingMat.dispose();
      upperWingMat.dispose();
      lowerWingMat.dispose();
    };
  }, [coverMat, mainWingMat, upperWingMat, lowerWingMat]);

  const makeHandlers = (part: ACPartId) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      document.body.style.cursor = "pointer";
      onHoverPart(part);
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto";
      onHoverPart(null);
    },
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelectPart(part);
    },
  });

  return (
    <>
      {/* Front decorative service panel assembly (supports hinged open & Z/Y explode) */}
      <group
        ref={(el) => {
          controlsRef.current.coverExplodeGroup = el;
        }}
        {...makeHandlers("cover")}
      >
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
              material={coverMat}
            />

            {/* Brushed aluminum lower trim line */}
            <mesh position={[0, -0.235, 0.024]}>
              <boxGeometry args={[3.22, 0.014, 0.006]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.85}
                roughness={0.22}
              />
            </mesh>

            {/* Top architectural shadow-seam trim */}
            <mesh position={[0, 0.252, 0.023]}>
              <boxGeometry args={[3.28, 0.008, 0.005]} />
              <meshStandardMaterial
                color="#e2e8f0"
                metalness={0.4}
                roughness={0.35}
              />
            </mesh>

            {/* Minimalist cool status OLED indicator bar */}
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
      </group>

      {/* Tri-wing louvers + vertical vane directional assembly (explodes cleanly down/out) */}
      <group
        ref={(el) => {
          controlsRef.current.louversExplodeGroup = el;
        }}
        {...makeHandlers("louvers")}
      >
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

        {/* Wing 1: Outer primary discharge louver */}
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
              material={mainWingMat}
            />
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
              material={upperWingMat}
            />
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
              material={lowerWingMat}
            />
          </group>
        </group>
      </group>
    </>
  );
}
