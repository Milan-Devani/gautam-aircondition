"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { gsap } from "gsap";
import * as THREE from "three";
import ACFan from "@/components/three/ACFan";
import ACPanels, { type ACPanelControls } from "@/components/three/ACPanels";

interface ACModelProps {
  progressRef: MutableRefObject<number>;
  deviceTier?: "mobile" | "tablet" | "desktop";
  reducedMotion?: boolean;
  onAnimationComplete?: () => void;
}

const FIN_COUNT = 28;
const SLAT_COUNT = 7;

export default function ACModel({
  progressRef,
  deviceTier = "desktop",
  reducedMotion = false,
  onAnimationComplete,
}: ACModelProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const coilFinsRef = useRef<THREE.InstancedMesh>(null!);
  const topSlatsRef = useRef<THREE.InstancedMesh>(null!);
  const outletLightRef = useRef<THREE.PointLight>(null!);

  const panelControlsRef = useRef<ACPanelControls>({
    frontPanelPivot: null,
    mainWingPivot: null,
    upperWingPivot: null,
    lowerWingPivot: null,
    verticalVanesGroup: null,
    ledMaterial: null,
  });

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const smoothedProgressRef = useRef(reducedMotion ? 0.56 : 0);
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
    const {
      frontPanelPivot,
      mainWingPivot,
      upperWingPivot,
      lowerWingPivot,
      ledMaterial,
    } = panelControlsRef.current;

    if (
      !group ||
      !frontPanelPivot ||
      !mainWingPivot ||
      !upperWingPivot ||
      !lowerWingPivot ||
      !ledMaterial
    ) {
      return;
    }

    group.visible = true;
    group.scale.setScalar(modelScale);
    group.position.set(0, modelOffsetY, 0);
    group.rotation.set(0.05, -0.18, 0);
    frontPanelPivot.rotation.set(0, 0, 0);
    mainWingPivot.rotation.set(0, 0, 0);
    upperWingPivot.rotation.set(0, 0, 0);
    lowerWingPivot.rotation.set(0.14, 0, 0);
    ledMaterial.emissiveIntensity = 0.6;

    const scaleProxy = { s: modelScale };

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.inOut" },
      });

      // Stage 1 (0.00 - 0.20): Closed AC unit settles square with soft presence
      timeline.to(
        group.rotation,
        {
          x: 0.07,
          y: -0.05,
          duration: 0.2,
          ease: "power2.out",
        },
        0
      );
      timeline.to(
        scaleProxy,
        {
          s: modelScale * 1.03,
          duration: 0.2,
          ease: "power2.out",
          onUpdate: () => {
            group.scale.setScalar(scaleProxy.s);
          },
        },
        0
      );

      // Stage 2 (0.20 - 0.44): Front panel lifts & primary louver unseals
      timeline.to(
        frontPanelPivot.rotation,
        {
          x: -Math.PI * 0.34,
          duration: 0.24,
          ease: "power3.inOut",
        },
        0.2
      );
      timeline.to(
        mainWingPivot.rotation,
        {
          x: -0.64,
          duration: 0.24,
          ease: "power3.inOut",
        },
        0.2
      );
      timeline.to(
        upperWingPivot.rotation,
        {
          x: -0.26,
          duration: 0.22,
          ease: "power2.out",
        },
        0.24
      );
      timeline.to(
        ledMaterial,
        {
          emissiveIntensity: 1.9,
          duration: 0.22,
        },
        0.2
      );
      timeline.to(
        group.rotation,
        {
          x: 0.11,
          y: 0.08,
          duration: 0.24,
        },
        0.2
      );

      // Stage 3 (0.44 - 0.70): Individual horizontal wings sweep open; blower starts
      timeline.to(
        mainWingPivot.rotation,
        {
          x: -0.84,
          duration: 0.26,
          ease: "power2.out",
        },
        0.44
      );
      timeline.to(
        upperWingPivot.rotation,
        {
          x: -0.58,
          duration: 0.26,
          ease: "power2.out",
        },
        0.44
      );
      timeline.to(
        lowerWingPivot.rotation,
        {
          x: -0.44,
          duration: 0.26,
          ease: "power2.out",
        },
        0.46
      );
      timeline.to(
        ledMaterial,
        {
          emissiveIntensity: 2.35,
          duration: 0.24,
        },
        0.44
      );

      // Stage 4 (0.70 - 0.88): Full aperture & wide-throw stance
      timeline.to(
        mainWingPivot.rotation,
        {
          x: -0.94,
          duration: 0.18,
          ease: "power2.out",
        },
        0.7
      );
      timeline.to(
        upperWingPivot.rotation,
        {
          x: -0.68,
          duration: 0.18,
          ease: "power2.out",
        },
        0.7
      );
      timeline.to(
        lowerWingPivot.rotation,
        {
          x: -0.56,
          duration: 0.18,
          ease: "power2.out",
        },
        0.7
      );
      timeline.to(
        group.rotation,
        {
          x: 0.13,
          y: 0.01,
          duration: 0.18,
        },
        0.7
      );

      // Stage 5 (0.88 - 1.00): Unit holds steady above descending airflow into next section
      timeline.to(
        group.position,
        {
          y: modelOffsetY + 0.04,
          duration: 0.12,
          ease: "power2.out",
        },
        0.88
      );
      timeline.to(
        group.rotation,
        {
          x: 0.09,
          y: 0,
          duration: 0.12,
          ease: "power2.out",
        },
        0.88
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
    if (!timeline || !group) return;

    const target = reducedMotion
      ? 0.56
      : Math.min(Math.max(progressRef.current, 0), 1);

    const dt = Math.min(delta, 0.05);
    smoothedProgressRef.current = reducedMotion
      ? target
      : THREE.MathUtils.damp(smoothedProgressRef.current, target, 10, dt);

    const p = smoothedProgressRef.current;
    timeline.progress(p);

    if (p >= 0.96) {
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        onAnimationComplete?.();
      }
    } else {
      hasCompletedRef.current = false;
    }

    const swingFactor = Math.min(1, Math.max(0, (p - 0.36) / 0.35));
    const t = state.clock.getElapsedTime();

    if (outletLightRef.current) {
      outletLightRef.current.intensity = 0.22 + swingFactor * 0.65;
    }

    if (!reducedMotion) {
      group.position.z = Math.sin(t * 0.9) * 0.025;

      const verticalRack = panelControlsRef.current.verticalVanesGroup;
      if (verticalRack && swingFactor > 0.02) {
        const sweep = Math.sin(t * 1.15) * 0.24 * swingFactor;
        for (let i = 0; i < verticalRack.children.length; i++) {
          const child = verticalRack.children[i];
          child.rotation.y = sweep + Math.sin(t * 0.8 + i * 0.18) * 0.03 * swingFactor;
        }
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, modelOffsetY, 0]}
      scale={modelScale}
    >
      {/* Main Back Chassis Shell */}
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

      {/* Rear Wall Mounting Plate */}
      <mesh position={[0, 0.02, -0.26]} receiveShadow>
        <boxGeometry args={[3.12, 0.78, 0.04]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} metalness={0.35} />
      </mesh>

      {/* Brushed Aluminum Side End Caps */}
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

      {/* Top Air Intake Slats (Instanced) */}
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

      {/* Evaporator Heat-Exchanger Cooling Fins (Instanced) */}
      <group position={[0, 0.15, 0.27]}>
        <instancedMesh
          ref={coilFinsRef}
          args={[finGeo, finMat, FIN_COUNT]}
        />

        {/* Copper & chilled manifold tubes */}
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
            emissiveIntensity={0.25}
            metalness={0.65}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Internal Cross-Flow Blower Rotor */}
      <ACFan progressRef={progressRef} reducedMotion={reducedMotion} />

      {/* Front Panel + 3 Articulated Horizontal Louver Wings + Vertical Vanes */}
      <ACPanels controlsRef={panelControlsRef} />

      {/* Cool internal illumination recessed cleanly inside evaporator plenum */}
      <pointLight
        ref={outletLightRef}
        position={[0, 0.08, 0.16]}
        color="#38bdf8"
        intensity={0.22}
        distance={2.2}
        decay={2}
      />
    </group>
  );
}
