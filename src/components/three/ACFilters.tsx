"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";

export type ACPartId = "cover" | "filters" | "coil" | "blower" | "louvers" | "controls" | "sensor";

interface ACFiltersProps {
  filtersGroupRef: MutableRefObject<THREE.Group | null>;
  isHighlighted: boolean;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
}

const RIB_XS = [-.46,-.28,-.10,.10,.28,.46];
const SIDES = [-.72,.72];
const FRAMES = [
  [0,.18,1.26,.028], [0,-.18,1.26,.028], [-.62,0,.028,.38], [.62,0,.028,.38],
] as const;

export default function ACFilters({
  filtersGroupRef, isHighlighted, onHoverPart, onSelectPart,
}: ACFiltersProps) {
  const frame = useRef<THREE.InstancedMesh>(null!);
  const screen = useRef<THREE.InstancedMesh>(null!);

  const resources = useMemo(() => ({
    unit: new THREE.BoxGeometry(1,1,1),
    frame: new THREE.MeshStandardMaterial({
      color: "#514f47", roughness: .48, metalness: .24, emissive: "#8d897b", emissiveIntensity: 0,
    }),
    screen: new THREE.MeshStandardMaterial({
      color: "#2d2c27", roughness: .74, metalness: .15, transparent: true,
      opacity: .48, depthWrite: false, emissive: "#8d897b", emissiveIntensity: 0,
    }),
  }), []);

  useEffect(() => {
    const part = new THREE.Object3D();
    const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, w: number, h: number, depth: number) => {
      part.position.set(x,y,z);
      part.scale.set(w,h,depth);
      part.updateMatrix();
      mesh.setMatrixAt(i,part.matrix);
    };
    let frameIndex = 0;
    SIDES.forEach((x, side) => {
      FRAMES.forEach(([dx,y,w,h]) => place(frame.current,frameIndex++,x+dx,y,0,w,h,.024));
      RIB_XS.forEach((dx) => place(frame.current,frameIndex++,x+dx,0,0,.018,.34,.022));
      place(screen.current,side,x,0,-.002,1.20,.33,.006);
    });
    for (const item of [frame.current,screen.current]) {
      item.instanceMatrix.needsUpdate = true;
      item.computeBoundingSphere();
    }
    return () => Object.values(resources).forEach((item) => item.dispose());
  }, [resources]);

  useEffect(() => {
    resources.frame.emissiveIntensity = isHighlighted ? .25 : 0;
    resources.screen.emissiveIntensity = isHighlighted ? .15 : 0;
  }, [isHighlighted, resources]);

  return (
    <group
      ref={(group) => { filtersGroupRef.current = group; }}
      position={[0,.16,.305]}
      onPointerOver={(event) => { event.stopPropagation(); onHoverPart("filters"); }}
      onPointerOut={() => onHoverPart(null)}
      onClick={(event) => { event.stopPropagation(); onSelectPart("filters"); }}
    >
      <instancedMesh ref={frame} args={[resources.unit,resources.frame,2*(FRAMES.length+RIB_XS.length)]} />
      <instancedMesh ref={screen} args={[resources.unit,resources.screen,2]} />
    </group>
  );
}
