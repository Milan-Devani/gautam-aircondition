"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  createAirflowRibbonMaterial,
  createChamberGlowMaterial,
} from "@/components/three/shaders";
import type { ACCoolingMode } from "@/components/three/ACFan";

export type ACLouverAngle = "auto" | "high" | "direct";

interface AirflowProps {
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  deviceTier?: "mobile" | "tablet" | "desktop";
  reducedMotion?: boolean;
}

interface StreamSeed {
  xBase: number;
  phase: number;
  speed: number;
  spreadX: number;
  dropY: number;
}

function createSoftMistTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, "rgba(14, 132, 199, 0.3)");
  gradient.addColorStop(0.38, "rgba(56, 189, 248, 0.14)");
  gradient.addColorStop(0.72, "rgba(125, 211, 252, 0.04)");
  gradient.addColorStop(1, "rgba(186, 230, 253, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Custom GLSL shader-driven flow-field ribbons, chamber volumetric wash, and diffused
 * mist particles responding cleanly to scroll choreography, mode, power, and explode state.
 */
export default function Airflow({
  progressRef,
  powerOn,
  coolingMode,
  louverAngle,
  manualExplode,
  deviceTier = "desktop",
  reducedMotion = false,
}: AirflowProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const pointsRef = useRef<THREE.Points>(null!);
  const pointsMatRef = useRef<THREE.PointsMaterial>(null!);

  const particleCount =
    deviceTier === "mobile" ? 64 : deviceTier === "tablet" ? 130 : 200;

  const ribbonLanes = useMemo(
    () =>
      deviceTier === "mobile"
        ? [-0.85, 0, 0.85]
        : [-1.25, -0.62, 0, 0.62, 1.25],
    [deviceTier]
  );

  const mistTexture = useMemo(() => createSoftMistTexture(), []);
  const chamberGlowMat = useMemo(() => createChamberGlowMaterial("#38bdf8"), []);

  const ribbonMaterials = useMemo(() => {
    return ribbonLanes.map((_, idx) =>
      createAirflowRibbonMaterial({
        deepColor: idx % 2 === 0 ? "#0284c7" : "#0ea5e9",
        lightColor: "#7dd3fc",
        phaseOffset: idx * 1.15,
      })
    );
  }, [ribbonLanes]);

  const ribbonGeometries = useMemo(() => {
    const segs = deviceTier === "mobile" ? 26 : 42;
    return ribbonLanes.map((xStart, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xStart, -0.22, 0.34),
        new THREE.Vector3(xStart * 1.05, -0.42, 0.78),
        new THREE.Vector3(
          xStart * 1.14 + (idx % 2 === 0 ? 0.08 : -0.08),
          -0.92,
          1.34
        ),
        new THREE.Vector3(xStart * 1.24, -1.7, 1.92),
      ]);
      return new THREE.TubeGeometry(curve, segs, 0.032, 8, false);
    });
  }, [ribbonLanes, deviceTier]);

  useEffect(() => {
    return () => {
      mistTexture?.dispose();
      chamberGlowMat.dispose();
      ribbonMaterials.forEach((mat) => mat.dispose());
      ribbonGeometries.forEach((geom) => geom.dispose());
    };
  }, [mistTexture, chamberGlowMat, ribbonMaterials, ribbonGeometries]);

  const { positions, colors, seeds } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    const seedList: StreamSeed[] = [];

    const deepCool = new THREE.Color("#0284c7");
    const skyCool = new THREE.Color("#38bdf8");

    for (let i = 0; i < particleCount; i++) {
      const xBase = (i / particleCount - 0.5) * 2.65;
      const phase = Math.random();
      const speed = 0.28 + Math.random() * 0.24;
      const spreadX = (Math.random() - 0.5) * 0.44;
      const dropY = 1.15 + Math.random() * 0.8;

      seedList.push({ xBase, phase, speed, spreadX, dropY });

      pos[i * 3] = xBase;
      pos[i * 3 + 1] = -0.24;
      pos[i * 3 + 2] = 0.34;

      const mixed = deepCool.clone().lerp(skyCool, Math.random() * 0.75);
      col[i * 3] = mixed.r;
      col[i * 3 + 1] = mixed.g;
      col[i * 3 + 2] = mixed.b;
    }

    return { positions: pos, colors: col, seeds: seedList };
  }, [particleCount]);

  useFrame((state) => {
    const p = Math.min(1, Math.max(0, progressRef.current));
    const scrollExplode = Math.min(1, Math.max(0, (p - 0.7) / 0.24));
    const explodeFactor = manualExplode ? 1 : scrollExplode;

    // Cooling airflow emerges at Stage 45%+, peaks through Stage 60%-75%, tapers cleanly on Explode
    const modeBoost = coolingMode === "turbo" ? 1.28 : coolingMode === "quiet" ? 0.62 : 1.0;
    const rawIntensity = reducedMotion
      ? 0.45
      : Math.min(1, Math.max(0, (p - 0.32) / 0.22));
    const intensity = powerOn
      ? Math.min(1, rawIntensity * modeBoost * (1 - explodeFactor * 0.65))
      : 0;

    if (groupRef.current) {
      groupRef.current.visible = intensity > 0.015;
    }

    const time = reducedMotion ? 0.4 : state.clock.getElapsedTime();
    const flowSpeed = coolingMode === "turbo" ? 1.5 : coolingMode === "quiet" ? 0.65 : 1.0;

    chamberGlowMat.uniforms.uTime.value = time;
    chamberGlowMat.uniforms.uIntensity.value = powerOn
      ? Math.min(1, (0.25 + rawIntensity * 0.75) * (1 - explodeFactor * 0.5))
      : 0;

    if (intensity <= 0.015) return;

    const pitchScale = louverAngle === "high" ? 0.65 : louverAngle === "direct" ? 1.25 : 1.0;
    const zBoost = louverAngle === "high" ? 1.3 : louverAngle === "direct" ? 0.85 : 1.0;

    ribbonMaterials.forEach((mat) => {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uIntensity.value = intensity;
      mat.uniforms.uFlowSpeed.value = flowSpeed;
    });

    if (pointsMatRef.current) {
      pointsMatRef.current.opacity = Math.min(0.54, intensity * 0.54);
    }

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;

      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const t = (s.phase + time * s.speed * flowSpeed) % 1;
        const arc = Math.sin(t * Math.PI * 0.85);

        arr[i * 3] =
          s.xBase * (1 + t * 0.28) +
          Math.sin(time * 1.6 + s.phase * 10) * 0.065 +
          s.spreadX * t;
        arr[i * 3 + 1] = -0.24 - t * t * s.dropY * pitchScale;
        arr[i * 3 + 2] = 0.34 + (arc * 1.45 + t * 0.35) * zBoost;
      }

      attr.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Volumetric cool cyan discharge wash plane inside air outlet */}
      <mesh position={[0, -0.2, 0.33]} material={chamberGlowMat}>
        <planeGeometry args={[2.9, 0.24]} />
      </mesh>

      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={particleCount}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          ref={pointsMatRef}
          size={deviceTier === "mobile" ? 0.24 : 0.34}
          map={mistTexture ?? undefined}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.NormalBlending}
          sizeAttenuation
        />
      </points>

      {ribbonGeometries.map((geometry, idx) => (
        <mesh
          key={idx}
          geometry={geometry}
          material={ribbonMaterials[idx]}
        />
      ))}
    </group>
  );
}
