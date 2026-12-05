"use client";

import { useEffect, useMemo, type MutableRefObject } from "react";
import * as THREE from "three";

export type ACPartId = "cover" | "filters" | "coil" | "blower" | "louvers";

interface ACFiltersProps {
  filtersGroupRef: MutableRefObject<THREE.Group | null>;
  isHighlighted: boolean;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
}

const RIB_XS = [-0.46, -0.28, -0.1, 0.1, 0.28, 0.46];

/**
 * Dual modular washable mesh air-filtration cassettes behind the front fascia.
 * Separates cleanly forward during 3D Exploded View for engineering inspection.
 */
export default function ACFilters({
  filtersGroupRef,
  isHighlighted,
  onHoverPart,
  onSelectPart,
}: ACFiltersProps) {
  const { frameMat, meshMat, ribGeo } = useMemo(() => {
    return {
      frameMat: new THREE.MeshStandardMaterial({
        color: "#64748b",
        roughness: 0.45,
        metalness: 0.25,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
      meshMat: new THREE.MeshStandardMaterial({
        color: "#1e293b",
        roughness: 0.72,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
        emissive: "#38bdf8",
        emissiveIntensity: 0,
      }),
      ribGeo: new THREE.BoxGeometry(0.018, 0.34, 0.022),
    };
  }, []);

  useEffect(() => {
    frameMat.emissiveIntensity = isHighlighted ? 0.45 : 0;
    meshMat.emissiveIntensity = isHighlighted ? 0.3 : 0;
  }, [isHighlighted, frameMat, meshMat]);

  useEffect(() => {
    return () => {
      frameMat.dispose();
      meshMat.dispose();
      ribGeo.dispose();
    };
  }, [frameMat, meshMat, ribGeo]);

  const handleOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    onHoverPart("filters");
  };

  const handleOut = () => {
    document.body.style.cursor = "auto";
    onHoverPart(null);
  };

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onSelectPart("filters");
  };

  return (
    <group
      ref={(el) => {
        filtersGroupRef.current = el;
      }}
      position={[0, 0.16, 0.305]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {[-0.72, 0.72].map((xOffset) => (
        <group key={xOffset} position={[xOffset, 0, 0]}>
          {/* Outer Filter Cassette Frame */}
          <mesh position={[0, 0.18, 0]} material={frameMat}>
            <boxGeometry args={[1.26, 0.028, 0.024]} />
          </mesh>
          <mesh position={[0, -0.18, 0]} material={frameMat}>
            <boxGeometry args={[1.26, 0.028, 0.024]} />
          </mesh>
          <mesh position={[-0.62, 0, 0]} material={frameMat}>
            <boxGeometry args={[0.028, 0.38, 0.024]} />
          </mesh>
          <mesh position={[0.62, 0, 0]} material={frameMat}>
            <boxGeometry args={[0.028, 0.38, 0.024]} />
          </mesh>

          {/* Fine Micro-Mesh Membrane */}
          <mesh position={[0, 0, -0.002]} material={meshMat}>
            <boxGeometry args={[1.2, 0.33, 0.006]} />
          </mesh>

          {/* Structural Support Grid Ribs */}
          {RIB_XS.map((rx) => (
            <mesh
              key={rx}
              geometry={ribGeo}
              material={frameMat}
              position={[rx, 0, 0]}
            />
          ))}
        </group>
      ))}
    </group>
  );
}
