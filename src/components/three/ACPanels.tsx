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

function makeCabinetLabel(value: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const drawing = canvas.getContext("2d");
  if (drawing) {
    drawing.fillStyle = color;
    drawing.font = value === "LG" ? "bold 58px Arial" : "500 70px monospace";
    drawing.textAlign = "center";
    drawing.textBaseline = "middle";
    drawing.fillText(value, 128, 49);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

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
  const labels = useMemo(() => ({
    mark: makeCabinetLabel("LG", "#615c56"),
    display: makeCabinetLabel("24", "#9b988b"),
  }), []);

  const { coverMat, mainWingMat, upperWingMat, lowerWingMat } = useMemo(() => {
    return {
      coverMat: new THREE.MeshStandardMaterial({
        color: "#eee8df",
        roughness: 0.24,
        metalness: 0.02,
        emissive: "#a09886",
        emissiveIntensity: 0,
      }),
      mainWingMat: new THREE.MeshStandardMaterial({
        color: "#e9e3d9",
        roughness: 0.42,
        metalness: 0.06,
        emissive: "#a09886",
        emissiveIntensity: 0,
      }),
      upperWingMat: new THREE.MeshStandardMaterial({
        color: "#ddd8ce",
        roughness: 0.42,
        metalness: 0.14,
        emissive: "#a09886",
        emissiveIntensity: 0,
      }),
      lowerWingMat: new THREE.MeshStandardMaterial({
        color: "#d1cbbf",
        roughness: 0.44,
        metalness: 0.18,
        emissive: "#a09886",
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
      labels.mark.dispose();
      labels.display.dispose();
      coverMat.dispose();
      mainWingMat.dispose();
      upperWingMat.dispose();
      lowerWingMat.dispose();
    };
  }, [coverMat, mainWingMat, upperWingMat, lowerWingMat, labels]);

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
          name="ServicePanelHinge"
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

            <mesh position={[0, -0.135, 0.024]}>
              <planeGeometry args={[0.29, 0.105]} />
              <meshBasicMaterial map={labels.mark} transparent depthWrite={false} />
            </mesh>
            <mesh position={[1.09, -0.073, 0.024]}>
              <planeGeometry args={[0.31, 0.116]} />
              <meshBasicMaterial map={labels.display} transparent opacity={0.73} depthWrite={false} />
            </mesh>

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
            <mesh position={[1.29, -0.256, 0.024]}>
              <boxGeometry args={[0.065, 0.009, 0.006]} />
              <meshStandardMaterial
                ref={(el) => {
                  controlsRef.current.ledMaterial = el;
                }}
                color="#e2ddca"
                emissive="#ede4cb"
                emissiveIntensity={0.21}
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
          name="OutletLouverPivot"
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
