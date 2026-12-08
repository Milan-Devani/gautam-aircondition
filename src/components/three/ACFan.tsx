"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ACPartId } from "./ACFilters";

export type ACCoolingMode = "quiet" | "cool" | "turbo";

interface ACFanProps {
  fanExplodeGroupRef: MutableRefObject<THREE.Group | null>;
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  isHighlighted: boolean;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
}

const RPM: Record<ACCoolingMode, number> = { quiet: .45, cool: 1, turbo: 1.65 };
const BLADE_COUNT = 17;
const RINGS = [-1.1, -.55, 0, .55, 1.1];

export default function ACFan({
  fanExplodeGroupRef, progressRef, powerOn, coolingMode, isHighlighted, onHoverPart, onSelectPart,
}: ACFanProps) {
  const rotor = useRef<THREE.Group>(null!);
  const blades = useRef<THREE.InstancedMesh>(null!);
  const rings = useRef<THREE.InstancedMesh>(null!);

  const resources = useMemo(() => ({
    blade: new THREE.BoxGeometry(2.38, .022, .008),
    ring: new THREE.CylinderGeometry(.108, .108, .018, 20),
    bladeMaterial: new THREE.MeshStandardMaterial({
      color: "#4a4b49", metalness: .70, roughness: .33, emissive: "#9b978a",
    }),
    ringMaterial: new THREE.MeshStandardMaterial({
      color: "#475569", metalness: .64, roughness: .34, emissive: "#9b978a",
    }),
  }), []);

  useEffect(() => {
    const item = new THREE.Object3D();
    for (let i = 0; i < BLADE_COUNT; i++) {
      const angle = i / BLADE_COUNT * Math.PI * 2;
      item.position.set(0, Math.cos(angle) * .095, Math.sin(angle) * .095);
      item.rotation.set(-angle + .35, 0, 0);
      item.updateMatrix();
      blades.current.setMatrixAt(i, item.matrix);
    }
    RINGS.forEach((x, index) => {
      item.position.set(x, 0, 0);
      item.rotation.set(0, 0, Math.PI / 2);
      item.updateMatrix();
      rings.current.setMatrixAt(index, item.matrix);
    });
    blades.current.instanceMatrix.needsUpdate = true;
    rings.current.instanceMatrix.needsUpdate = true;
    blades.current.computeBoundingSphere();
    rings.current.computeBoundingSphere();
    return () => Object.values(resources).forEach((item) => item.dispose());
  }, [resources]);

  useEffect(() => {
    resources.bladeMaterial.emissiveIntensity = resources.ringMaterial.emissiveIntensity = isHighlighted ? .22 : 0;
  }, [isHighlighted, resources]);

  useFrame(() => {
    if (rotor.current && powerOn) {
      rotor.current.rotation.x = Math.max(0, progressRef.current - .71) * 38 * RPM[coolingMode];
    }
  });

  return (
    <group
      ref={(group) => { fanExplodeGroupRef.current = group; }}
      position={[0,-.2,.14]}
      onPointerOver={(event) => { event.stopPropagation(); onHoverPart("blower"); }}
      onPointerOut={() => onHoverPart(null)}
      onClick={(event) => { event.stopPropagation(); onSelectPart("blower"); }}
    >
      <group ref={rotor}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[.022,.022,2.55,14]} />
          <meshStandardMaterial color="#64748b" metalness={.85} roughness={.25} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[.075,.075,2.42,20]} />
          <meshStandardMaterial color="#273038" metalness={.45} roughness={.5} />
        </mesh>
        <instancedMesh ref={rings} args={[resources.ring, resources.ringMaterial, RINGS.length]} />
        <instancedMesh ref={blades} args={[resources.blade, resources.bladeMaterial, BLADE_COUNT]} />
      </group>
    </group>
  );
}
