"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { gsap } from "gsap";
import * as THREE from "three";
import ACFan, { type ACCoolingMode } from "@/components/three/ACFan";
import ACPanels, { type ACPanelControls } from "@/components/three/ACPanels";
import ACFilters, { type ACPartId } from "@/components/three/ACFilters";
import type { ACLouverAngle } from "@/components/three/Airflow";

interface ACModelProps {
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  highlightedPart: ACPartId | null;
  onHoverPart: (part: ACPartId | null) => void;
  onSelectPart: (part: ACPartId) => void;
  deviceTier?: "mobile" | "tablet" | "desktop";
  reducedMotion?: boolean;
  onAnimationComplete?: () => void;
}

const FIN_COUNT = 28;
const SLAT_COUNT = 7;

export default function ACModel({
  progressRef,
  powerOn,
  coolingMode,
  louverAngle,
  manualExplode,
  highlightedPart,
  onHoverPart,
  onSelectPart,
  deviceTier = "desktop",
  reducedMotion = false,
  onAnimationComplete,
}: ACModelProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const chassisGroupRef = useRef<THREE.Group | null>(null);
  const coilGroupRef = useRef<THREE.Group | null>(null);
  const filtersGroupRef = useRef<THREE.Group | null>(null);
  const fanExplodeGroupRef = useRef<THREE.Group | null>(null);

  const coilFinsRef = useRef<THREE.InstancedMesh>(null!);
  const topSlatsRef = useRef<THREE.InstancedMesh>(null!);
  const outletLightRef = useRef<THREE.PointLight>(null!);

  const panelControlsRef = useRef<ACPanelControls>({
    coverExplodeGroup: null,
    frontPanelPivot: null,
    louversExplodeGroup: null,
    mainWingPivot: null,
    upperWingPivot: null,
    lowerWingPivot: null,
    verticalVanesGroup: null,
    ledMaterial: null,
  });

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const smoothedProgressRef = useRef(reducedMotion ? 0.52 : 0);
  const smoothedPowerRef = useRef(powerOn ? 1 : 0);
  const smoothedExplodeRef = useRef(0);
  const hasCompletedRef = useRef(false);

  const modelScale =
    deviceTier === "mobile" ? 0.72 : deviceTier === "tablet" ? 0.96 : 1.16;
  const modelOffsetY =
    deviceTier === "mobile" ? 0.14 : deviceTier === "tablet" ? 0.1 : 0.08;

  const { finGeo, finMat, slatGeo, slatMat } = useMemo(() => {
    return {
      finGeo: new THREE.BoxGeometry(0.014, 0.36, 0.09),
      finMat: new THREE.MeshStandardMaterial({
        color: "#93c5fd",
        metalness: 0.82,
        roughness: 0.24,
        emissive: "#0284c7",
        emissiveIntensity: 0,
      }),
      slatGeo: new THREE.BoxGeometry(3.1, 0.014, 0.02),
      slatMat: new THREE.MeshStandardMaterial({
        color: "#cbd5e1",
        roughness: 0.38,
        metalness: 0.28,
      }),
    };
  }, []);

  useEffect(() => {
    finMat.emissiveIntensity = highlightedPart === "coil" ? 0.55 : 0;
  }, [highlightedPart, finMat]);

  useEffect(() => {
    return () => {
      finGeo.dispose();
      finMat.dispose();
      slatGeo.dispose();
      slatMat.dispose();
    };
  }, [finGeo, finMat, slatGeo, slatMat]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (coilFinsRef.current) {
      for (let i = 0; i < FIN_COUNT; i++) {
        const x = -1.32 + (i / (FIN_COUNT - 1)) * 2.64;
        dummy.position.set(x, 0, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        coilFinsRef.current.setMatrixAt(i, dummy.matrix);
      }
      coilFinsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (topSlatsRef.current) {
      for (let i = 0; i < SLAT_COUNT; i++) {
        const z = -0.16 + i * 0.052;
        dummy.position.set(0, 0, z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        topSlatsRef.current.setMatrixAt(i, dummy.matrix);
      }
      topSlatsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useEffect(() => {
    const group = groupRef.current;
    const { frontPanelPivot, ledMaterial } = panelControlsRef.current;

    if (!group || !frontPanelPivot || !ledMaterial) {
      return;
    }

    group.visible = true;
    group.scale.setScalar(modelScale);
    group.position.set(0, modelOffsetY, 0);
    group.rotation.set(0.05, -0.18, 0);

    const scaleProxy = { s: modelScale };

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.inOut" },
      });

      // 0% - 15%: Initial appearance -> slow product rotation & subtle approach
      timeline.to(
        group.rotation,
        {
          x: 0.08,
          y: 0.14,
          duration: 0.18,
          ease: "power2.out",
        },
        0
      );
      timeline.to(
        scaleProxy,
        {
          s: modelScale * 1.03,
          duration: 0.18,
          ease: "power2.out",
          onUpdate: () => {
            group.scale.setScalar(scaleProxy.s);
          },
        },
        0
      );

      // 15% - 45%: Product reveal & mechanical open rotation
      timeline.to(
        group.rotation,
        {
          x: 0.12,
          y: -0.06,
          duration: 0.3,
        },
        0.18
      );

      // 45% - 75%: Cooling & Airflow active presentation
      timeline.to(
        group.rotation,
        {
          x: 0.1,
          y: 0.04,
          duration: 0.27,
        },
        0.48
      );

      // 75% - 100%: Architectural 3/4 exploded inspection angle
      timeline.to(
        group.rotation,
        {
          x: 0.18,
          y: -0.34,
          duration: 0.25,
          ease: "power2.out",
        },
        0.75
      );
      timeline.to(
        group.position,
        {
          y: modelOffsetY - 0.04,
          duration: 0.25,
          ease: "power2.out",
        },
        0.75
      );

      timelineRef.current = timeline;
    });

    return () => {
      timelineRef.current = null;
      ctx.revert();
    };
  }, [modelOffsetY, modelScale]);

  useFrame((state, delta) => {
    const timeline = timelineRef.current;
    const group = groupRef.current;
    const {
      coverExplodeGroup,
      frontPanelPivot,
      louversExplodeGroup,
      mainWingPivot,
      upperWingPivot,
      lowerWingPivot,
      verticalVanesGroup,
      ledMaterial,
    } = panelControlsRef.current;

    if (
      !timeline ||
      !group ||
      !frontPanelPivot ||
      !mainWingPivot ||
      !upperWingPivot ||
      !lowerWingPivot ||
      !ledMaterial
    ) {
      return;
    }

    const target = reducedMotion
      ? 0.52
      : Math.min(Math.max(progressRef.current, 0), 1);

    const dt = Math.min(delta, 0.05);
    smoothedProgressRef.current = reducedMotion
      ? target
      : THREE.MathUtils.damp(smoothedProgressRef.current, target, 10, dt);

    const p = smoothedProgressRef.current;
    timeline.progress(p);

    // Smooth power response & mechanical wing articulation
    const powerTarget = powerOn ? 1 : 0;
    smoothedPowerRef.current = reducedMotion
      ? powerTarget
      : THREE.MathUtils.damp(smoothedPowerRef.current, powerTarget, 8, dt);
    const pw = smoothedPowerRef.current;

    const scrollPanelOpen = Math.min(1, Math.max(0, (p - 0.14) / 0.22));
    const scrollLouversOpen = Math.min(1, Math.max(0, (p - 0.28) / 0.22));

    const modeOpenBoost = coolingMode === "turbo" ? 1.12 : coolingMode === "quiet" ? 0.72 : 1.0;
    const angleBias =
      louverAngle === "high" ? 0.24 : louverAngle === "direct" ? -0.18 : 0;

    frontPanelPivot.rotation.x = -Math.PI * 0.34 * scrollPanelOpen * pw;
    mainWingPivot.rotation.x = (-0.88 * modeOpenBoost + angleBias) * scrollLouversOpen * pw;
    upperWingPivot.rotation.x = (-0.62 * modeOpenBoost + angleBias * 0.7) * scrollLouversOpen * pw;
    lowerWingPivot.rotation.x =
      0.14 * (1 - scrollLouversOpen * pw) + (-0.52 * modeOpenBoost + angleBias * 0.5) * scrollLouversOpen * pw;

    // LED indicator activation
    ledMaterial.emissiveIntensity =
      (0.25 + scrollPanelOpen * 1.9 * (coolingMode === "turbo" ? 1.25 : 1)) * pw;

    // 75% - 100% Exploded View Separation (also responsive to manualExplode toggle)
    const scrollExplode = Math.min(1, Math.max(0, (p - 0.72) / 0.22));
    const explodeTarget = manualExplode ? 1 : scrollExplode;
    smoothedExplodeRef.current = reducedMotion
      ? explodeTarget
      : THREE.MathUtils.damp(smoothedExplodeRef.current, explodeTarget, 7.5, dt);
    const ex = smoothedExplodeRef.current;

    if (coverExplodeGroup) {
      coverExplodeGroup.position.set(0, ex * 0.26, ex * 0.88);
    }
    if (filtersGroupRef.current) {
      filtersGroupRef.current.position.set(0, 0.16 + ex * 0.16, 0.305 + ex * 0.56);
    }
    if (coilGroupRef.current) {
      coilGroupRef.current.position.set(0, 0.15 + ex * 0.12, 0.27 + ex * 0.26);
    }
    if (fanExplodeGroupRef.current) {
      fanExplodeGroupRef.current.position.set(0, -0.2 - ex * 0.14, 0.14 + ex * 0.08);
    }
    if (louversExplodeGroup) {
      louversExplodeGroup.position.set(0, -ex * 0.34, ex * 0.44);
    }
    if (chassisGroupRef.current) {
      chassisGroupRef.current.position.set(0, 0, -ex * 0.34);
    }

    if (p >= 0.96) {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onAnimationComplete?.();
      }
    } else {
      hasCompletedRef.current = false;
    }

    const activeSwing = scrollLouversOpen * pw;
    const t = state.clock.getElapsedTime();

    if (outletLightRef.current) {
      outletLightRef.current.intensity = (0.18 + activeSwing * 0.7) * (1 - ex * 0.4);
    }

    if (!reducedMotion) {
      group.position.z = Math.sin(t * 0.9) * 0.025;

      if (verticalVanesGroup && activeSwing > 0.02) {
        const sweep =
          louverAngle === "auto"
            ? Math.sin(t * 1.15) * 0.26 * activeSwing
            : louverAngle === "high"
            ? 0.18 * activeSwing
            : -0.18 * activeSwing;
        for (let i = 0; i < verticalVanesGroup.children.length; i++) {
          verticalVanesGroup.children[i].rotation.y =
            sweep + Math.sin(t * 0.8 + i * 0.18) * 0.025 * activeSwing;
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, modelOffsetY, 0]} scale={modelScale}>
      {/* Rear Chassis + Wall Plate + Plenums */}
      <group
        ref={(el) => {
          chassisGroupRef.current = el;
        }}
      >
        <RoundedBox
          args={[3.42, 0.94, 0.56]}
          radius={0.08}
          smoothness={5}
          position={[0, 0.02, 0.02]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#f1f5f9" roughness={0.26} metalness={0.07} />
        </RoundedBox>

        <mesh position={[0, 0.02, -0.26]} receiveShadow>
          <boxGeometry args={[3.12, 0.78, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.5} metalness={0.35} />
        </mesh>

        <RoundedBox
          args={[0.05, 0.88, 0.54]}
          radius={0.02}
          smoothness={3}
          position={[-1.7, 0.02, 0.02]}
        >
          <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.45} />
        </RoundedBox>
        <RoundedBox
          args={[0.05, 0.88, 0.54]}
          radius={0.02}
          smoothness={3}
          position={[1.7, 0.02, 0.02]}
        >
          <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.45} />
        </RoundedBox>

        <instancedMesh
          ref={topSlatsRef}
          args={[slatGeo, slatMat, SLAT_COUNT]}
          position={[0, 0.495, 0.02]}
        />

        {/* Dark Recessed Evaporator & Air Outlet Plenum */}
        <mesh position={[0, 0.14, 0.25]}>
          <boxGeometry args={[3.04, 0.46, 0.14]} />
          <meshStandardMaterial color="#071b35" roughness={0.85} metalness={0.2} />
        </mesh>
        <mesh position={[0, -0.22, 0.2]}>
          <boxGeometry args={[2.98, 0.24, 0.24]} />
          <meshStandardMaterial color="#051326" roughness={0.9} metalness={0.15} />
        </mesh>
      </group>

      {/* Evaporator Heat-Exchanger Coil (interactive & explodeable) */}
      <group
        ref={(el) => {
          coilGroupRef.current = el;
        }}
        position={[0, 0.15, 0.27]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHoverPart("coil");
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
          onHoverPart(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectPart("coil");
        }}
      >
        <instancedMesh ref={coilFinsRef} args={[finGeo, finMat, FIN_COUNT]} />

        <mesh position={[0, 0.11, 0.035]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 10]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.02, 0.045]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 10]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.14, 0.035]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, 2.8, 10]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.28}
            metalness={0.65}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Dual Washable Mesh Filters */}
      <ACFilters
        filtersGroupRef={filtersGroupRef}
        isHighlighted={highlightedPart === "filters"}
        onHoverPart={onHoverPart}
        onSelectPart={onSelectPart}
      />

      {/* Internal Cross-Flow Blower Rotor */}
      <ACFan
        fanExplodeGroupRef={fanExplodeGroupRef}
        progressRef={progressRef}
        powerOn={powerOn}
        coolingMode={coolingMode}
        isHighlighted={highlightedPart === "blower"}
        onHoverPart={onHoverPart}
        onSelectPart={onSelectPart}
        reducedMotion={reducedMotion}
      />

      {/* Front Panel + Tri-Wing Louvers + Vertical Vanes */}
      <ACPanels
        controlsRef={panelControlsRef}
        highlightedPart={highlightedPart}
        onHoverPart={onHoverPart}
        onSelectPart={onSelectPart}
      />

      {/* Cool internal illumination recessed inside plenum */}
      <pointLight
        ref={outletLightRef}
        position={[0, 0.08, 0.16]}
        color="#38bdf8"
        intensity={0.18}
        distance={2.2}
        decay={2}
      />
    </group>
  );
}
