"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface AirflowProps {
  progressRef: MutableRefObject<number>;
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
  gradient.addColorStop(0, "rgba(14, 132, 199, 0.32)");
  gradient.addColorStop(0.38, "rgba(56, 189, 248, 0.15)");
  gradient.addColorStop(0.72, "rgba(125, 211, 252, 0.05)");
  gradient.addColorStop(1, "rgba(186, 230, 253, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Volumetric cool air ribbons and mist streams emerging from the AC outlet.
 * Reads scroll progress via ref in useFrame so scroll motion avoids React re-renders.
 */
export default function Airflow({
  progressRef,
  deviceTier = "desktop",
  reducedMotion = false,
}: AirflowProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const pointsRef = useRef<THREE.Points>(null!);
  const pointsMatRef = useRef<THREE.PointsMaterial>(null!);
  const ribbonRefs = useRef<(THREE.Mesh | null)[]>([]);

  const particleCount =
    deviceTier === "mobile" ? 64 : deviceTier === "tablet" ? 140 : 210;

  const ribbonLanes = useMemo(
    () =>
      deviceTier === "mobile"
        ? [-0.85, 0, 0.85]
        : [-1.25, -0.62, 0, 0.62, 1.25],
    [deviceTier]
  );

  const mistTexture = useMemo(() => createSoftMistTexture(), []);

  useEffect(() => {
    return () => {
      mistTexture?.dispose();
    };
  }, [mistTexture]);

  const { positions, colors, seeds } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    const seedList: StreamSeed[] = [];

    const deepCool = new THREE.Color("#0284c7");
    const skyCool = new THREE.Color("#38bdf8");

    for (let i = 0; i < particleCount; i++) {
      const xBase = (i / particleCount - 0.5) * 2.55;
      const phase = Math.random();
      const speed = 0.28 + Math.random() * 0.24;
      const spreadX = (Math.random() - 0.5) * 0.44;
      const dropY = 1.15 + Math.random() * 0.75;

      seedList.push({ xBase, phase, speed, spreadX, dropY });

      pos[i * 3] = xBase;
      pos[i * 3 + 1] = -0.25;
      pos[i * 3 + 2] = 0.34;

      const mixed = deepCool.clone().lerp(skyCool, Math.random() * 0.75);
      col[i * 3] = mixed.r;
      col[i * 3 + 1] = mixed.g;
      col[i * 3 + 2] = mixed.b;
    }

    return { positions: pos, colors: col, seeds: seedList };
  }, [particleCount]);

  const ribbonGeometries = useMemo(() => {
    const segs = deviceTier === "mobile" ? 22 : 36;
    return ribbonLanes.map((xStart, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xStart, -0.24, 0.33),
        new THREE.Vector3(xStart * 1.04, -0.44, 0.74),
        new THREE.Vector3(
          xStart * 1.12 + (idx % 2 === 0 ? 0.08 : -0.08),
          -0.9,
          1.28
        ),
        new THREE.Vector3(xStart * 1.22, -1.62, 1.85),
      ]);
      return new THREE.TubeGeometry(curve, segs, 0.028, 8, false);
    });
  }, [ribbonLanes, deviceTier]);

  useEffect(() => {
    return () => {
      ribbonGeometries.forEach((geom) => geom.dispose());
    };
  }, [ribbonGeometries]);

  useFrame((state) => {
    const p = Math.min(1, Math.max(0, progressRef.current));
    const intensity = reducedMotion
      ? 0.45
      : Math.min(1, Math.max(0, (p - 0.38) / 0.34));

    if (groupRef.current) {
      groupRef.current.visible = intensity > 0.015;
    }
    if (intensity <= 0.015) return;

    const time = reducedMotion ? 0.5 : state.clock.getElapsedTime();
    const reachBoost = 1 + Math.max(0, p - 0.7) * 1.15;

    if (pointsMatRef.current) {
      pointsMatRef.current.opacity = Math.min(0.54, intensity * 0.54);
    }

    if (pointsRef.current) {
      const attr = pointsRef.current.geometry.attributes
        .position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;

      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const t = (s.phase + time * s.speed) % 1;
        const arc = Math.sin(t * Math.PI * 0.85);

        arr[i * 3] =
          s.xBase * (1 + t * 0.28) +
          Math.sin(time * 1.6 + s.phase * 10) * 0.06 +
          s.spreadX * t;
        arr[i * 3 + 1] = -0.24 - t * t * s.dropY * reachBoost;
        arr[i * 3 + 2] = 0.33 + arc * 1.4 + t * 0.35;
      }

      attr.needsUpdate = true;
    }

    ribbonRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const pulse = reducedMotion
        ? 0.75
        : 0.55 + 0.45 * Math.sin(time * 2.1 - idx * 0.7);
      mat.opacity = intensity * 0.32 * pulse;
      mesh.position.y = reducedMotion
        ? 0
        : Math.sin(time * 1.4 + idx) * 0.028;
    });
  });

  return (
    <group ref={groupRef}>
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
          ref={(el) => {
            ribbonRefs.current[idx] = el;
          }}
        >
          <meshBasicMaterial
            color={idx % 2 === 0 ? "#0284c7" : "#38bdf8"}
            transparent
            opacity={0}
            depthWrite={false}
            blending={THREE.NormalBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
