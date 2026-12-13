"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import ACFan, { type ACCoolingMode } from "./ACFan";
import ACPanels, { type ACPanelControls } from "./ACPanels";
import ACFilters, { type ACPartId } from "./ACFilters";
import Airflow, { type ACLouverAngle } from "./Airflow";
import { easeBetween, SHOWROOM } from "@/components/animations/scrollTimelines";

interface ACModelProps {
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  panelOverride: boolean | null;
  highlightedPart: ACPartId | null;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
  deviceTier: "mobile" | "desktop";
}

const FIN_COUNT = 68;
const TABS = [-1.46, -1.28, 1.28, 1.46];
const COPPER_ROWS = [-0.13, -0.05, 0.04, 0.13];
const CHIPS = [[-0.078, 0.08], [0.06, 0.073], [-0.04, -0.045], [0.068, -0.095]];

export default function ACModel({
  progressRef, powerOn, coolingMode, louverAngle, manualExplode, panelOverride,
  highlightedPart, onHoverPart, onSelectPart, deviceTier,
}: ACModelProps) {
  const panelControls = useRef<ACPanelControls>({
    coverExplodeGroup: null, frontPanelPivot: null, louversExplodeGroup: null,
    mainWingPivot: null, upperWingPivot: null, lowerWingPivot: null,
    verticalVanesGroup: null, ledMaterial: null, displayMaterial: null,
  });
  const filters = useRef<THREE.Group | null>(null);
  const blower = useRef<THREE.Group | null>(null);
  const coil = useRef<THREE.Group>(null!);
  const chassis = useRef<THREE.Group>(null!);
  const fins = useRef<THREE.InstancedMesh>(null!);
  const electronics = useRef<THREE.Group>(null!);
  const manual = useRef({ panel: 0, exploded: 0, angle: 0 });
  const discharge = useRef({ tilt: 0, aperture: 0 });
  const finMaterial = useRef<THREE.MeshStandardMaterial>(null!);

  const copperBends = useMemo(() =>
    COPPER_ROWS.slice(0, -1).map((row, index) => {
      const side = index % 2 ? -1 : 1;
      const x = side * 1.32;
      return new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, row, 0.039),
        new THREE.Vector3(x + side * 0.055, row + 0.01, 0.044),
        new THREE.Vector3(x + side * 0.055, COPPER_ROWS[index + 1] - 0.01, 0.044),
        new THREE.Vector3(x, COPPER_ROWS[index + 1], 0.039),
      ]);
    }), []);

  useEffect(() => {
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < FIN_COUNT; index++) {
      matrix.makeTranslation(-1.31 + 2.62 * index / (FIN_COUNT - 1), 0, 0);
      fins.current.setMatrixAt(index, matrix);
    }
    fins.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ invalidate }, delta) => {
    const p = progressRef.current;
    const {
      coverExplodeGroup, frontPanelPivot, louversExplodeGroup, mainWingPivot,
      upperWingPivot, lowerWingPivot, verticalVanesGroup, ledMaterial, displayMaterial,
    } = panelControls.current;
    if (!frontPanelPivot || !mainWingPivot || !upperWingPivot || !lowerWingPivot) return;

    const dt = Math.min(delta, 0.05);
    const lift = easeBetween(p, SHOWROOM.mechanics, 0.713);
    const shut = easeBetween(p, 0.794, SHOWROOM.airflow);
    const openPanel = lift * (1 - shut);
    const louverOpen = easeBetween(p, 0.68, 0.725);
    const filterLift = easeBetween(p, 0.712, 0.753) * (1 - easeBetween(p, 0.763, 0.809));
    const angle = louverAngle === "high" ? 0.23 : louverAngle === "direct" ? -0.17 : 0;
    const panelTarget = panelOverride === null ? 0 : panelOverride ? 1 : -1;
    const explodeTarget = Number(manualExplode);
    manual.current.panel = THREE.MathUtils.damp(
      manual.current.panel, panelTarget, 12, dt
    );
    manual.current.exploded = THREE.MathUtils.damp(manual.current.exploded, explodeTarget, 10, dt);
    manual.current.angle = THREE.MathUtils.damp(manual.current.angle, angle, 12, dt);
    if (Math.abs(manual.current.panel - panelTarget) + Math.abs(manual.current.exploded - explodeTarget)
      + Math.abs(manual.current.angle - angle) > .001) {
      invalidate();
    }
    const edit = manual.current.panel;
    const exploded = manual.current.exploded;
    const panel = Math.max(exploded, edit >= 0 ? openPanel + (1 - openPanel) * edit : openPanel * (1 + edit));
    const vent = louverOpen * Number(powerOn);
    const throwAngle = manual.current.angle;

    frontPanelPivot.rotation.x = -1.91 * panel;
    mainWingPivot.rotation.x = (-0.84 + throwAngle) * vent;
    upperWingPivot.rotation.x = (-0.64 + throwAngle * 0.75) * vent;
    lowerWingPivot.rotation.x = (-0.43 + throwAngle * 0.55) * vent;
    discharge.current.tilt = -throwAngle;
    discharge.current.aperture = vent * (1 - panel);

    if (verticalVanesGroup) {
      const direction = louverAngle === "auto" ? Math.sin(p * 38) * 0.14 : louverAngle === "high" ? 0.14 : -0.10;
      verticalVanesGroup.children.forEach((vane) => { vane.rotation.y = direction * vent; });
    }

    coverExplodeGroup?.position.set(0, 0.13 * exploded, 0.48 * exploded);
    louversExplodeGroup?.position.set(0, -0.21 * exploded, 0.34 * exploded);
    filters.current?.position.set(0, 0.15 + 0.31 * filterLift * panel + 0.12 * exploded, 0.30 + 0.13 * filterLift * panel + 0.37 * exploded);
    coil.current.position.set(0, 0.13 + 0.07 * exploded, 0.19 + 0.20 * exploded);
    blower.current?.position.set(0, -0.24 - 0.12 * exploded, 0.13 + 0.20 * exploded);
    electronics.current.position.z = 0.14 + 0.22 * exploded;
    chassis.current.position.z = -0.21 * exploded;
    finMaterial.current.emissiveIntensity = highlightedPart === "coil" ? 0.30 :
      0.12 * easeBetween(p, 0.732, 0.757) * (1 - easeBetween(p, 0.765, 0.79));
    if (ledMaterial) ledMaterial.emissiveIntensity = powerOn ? 0.21 : 0;
    if (displayMaterial) displayMaterial.opacity = powerOn ? .75 : 0;
  }, -1);

  const handlers = (id: ACPartId) => ({
    onPointerOver: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      onHoverPart(id);
    },
    onPointerOut: () => onHoverPart(null),
    onClick: (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      onSelectPart(id);
    },
  });

  return (
    <group scale={[1, 1.13, 1]}>
      <group ref={chassis}>
        <RoundedBox args={[3.42, 0.88, 0.16]} radius={0.075} smoothness={5} position={[0, 0.02, -0.24]}>
          <meshStandardMaterial color="#eae5dd" roughness={0.34} metalness={0.02} />
        </RoundedBox>
        {[-1.57, 1.57].map((x) => (
          <RoundedBox key={x} args={[0.28, 0.86, 0.52]} radius={0.078} smoothness={5} position={[x, 0.01, 0.02]}>
            <meshStandardMaterial color="#f0ebe4" roughness={0.33} metalness={0.02} />
          </RoundedBox>
        ))}
        <RoundedBox args={[3.28, 0.086, 0.48]} radius={0.036} smoothness={4} position={[0, -0.378, 0.022]}>
          <meshStandardMaterial color="#e7e0d7" roughness={0.38} />
        </RoundedBox>
        <RoundedBox args={[3.27, 0.077, 0.46]} radius={0.035} smoothness={4} position={[0, 0.423, 0]}>
          <meshStandardMaterial color="#f3eee7" roughness={0.32} />
        </RoundedBox>
        <mesh position={[0, -0.24, -0.05]}>
          <boxGeometry args={[2.92, 0.24, 0.24]} />
          <meshStandardMaterial color="#252523" roughness={0.8} />
        </mesh>
        {TABS.map((x) => (
          <mesh key={x} position={[x, 0.398, 0.245]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.11, 14]} />
            <meshStandardMaterial color="#726e65" roughness={0.3} metalness={0.6} />
          </mesh>
        ))}
      </group>

      <group ref={coil} {...handlers("coil")}>
        <instancedMesh ref={fins} args={[null, null, FIN_COUNT]}>
          <boxGeometry args={[0.013, 0.37, 0.105]} />
          <meshStandardMaterial ref={finMaterial} color="#aaa8a2" metalness={0.69} roughness={0.35} emissive="#9c9b8b" emissiveIntensity={0} />
        </instancedMesh>
        {COPPER_ROWS.map((y) => (
          <mesh key={y} position={[0, y, 0.039]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 2.67, 14]} />
            <meshStandardMaterial color="#b8734f" metalness={0.85} roughness={0.34} />
          </mesh>
        ))}
        {copperBends.map((curve, index) => (
          <mesh key={index}>
            <tubeGeometry args={[curve, 10, 0.017, 8, false]} />
            <meshStandardMaterial color="#b47351" metalness={0.85} roughness={0.32} />
          </mesh>
        ))}
      </group>

      <group ref={electronics} position={[1.34, 0.08, 0.14]} {...handlers("controls")}>
        <RoundedBox args={[0.34, 0.45, 0.035]} radius={0.013} smoothness={2}>
          <meshStandardMaterial color={highlightedPart === "controls" ? "#62775d" : "#394f3d"} roughness={0.49} />
        </RoundedBox>
        {CHIPS.map(([x, y]) => (
          <mesh key={x} position={[x, y, 0.032]}>
            <boxGeometry args={[0.052, 0.076, 0.026]} />
            <meshStandardMaterial color="#2e2b25" roughness={0.39} />
          </mesh>
        ))}
        {[-0.099, -0.049, 0.001, 0.051].map((x) => (
          <mesh key={x} position={[x, 0.179, 0.026]}>
            <boxGeometry args={[0.031, 0.046, 0.025]} />
            <meshStandardMaterial color="#d3c5aa" roughness={0.46} />
          </mesh>
        ))}
      </group>

      <group position={[-1.29, 0.297, 0.29]} {...handlers("sensor")}>
        <mesh rotation={[0, 0, 0.55]}>
          <capsuleGeometry args={[0.018, 0.09, 4, 10]} />
          <meshStandardMaterial color={highlightedPart === "sensor" ? "#ddbb6d" : "#a38a60"} metalness={0.55} roughness={0.38} />
        </mesh>
      </group>

      <ACFilters filtersGroupRef={filters} isHighlighted={highlightedPart === "filters"} onHoverPart={onHoverPart} onSelectPart={onSelectPart} />
      <ACFan fanExplodeGroupRef={blower} progressRef={progressRef} powerOn={powerOn} coolingMode={coolingMode} isHighlighted={highlightedPart === "blower"} onHoverPart={onHoverPart} onSelectPart={onSelectPart} />
      <ACPanels controlsRef={panelControls} highlightedPart={highlightedPart} onHoverPart={onHoverPart} onSelectPart={onSelectPart} />
      <Airflow progressRef={progressRef} coolingMode={coolingMode} dischargeRef={discharge} deviceTier={deviceTier} />
    </group>
  );
}
