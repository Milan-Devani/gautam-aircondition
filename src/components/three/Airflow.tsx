"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface AirflowProps {
  intensity: number;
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
  const size = 64;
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
  gradient.addColorStop(0, "rgba(14, 116, 178, 0.92)");
  gradient.addColorStop(0.45, "rgba(56, 189, 248, 0.55)");
  gradient.addColorStop(1, "rgba(56, 189, 248, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Volumetric-looking cool air stream ribbons and responsive soft mist particles
 * rendered cleanly over the sunlit architectural showroom backdrop.
 */
export default function Airflow({
  intensity,
  deviceTier = "desktop",
  reducedMotion = false,
}: AirflowProps) {
  const pointsRef = useRef<THREE.Points>(null!);
  const ribbonRefs = useRef<(THREE.Mesh | null)[]>([]);

  const particleCount =
    deviceTier === "mobile" ? 90 : deviceTier === "tablet" ? 160 : 240;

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
      const spreadX = (Math.random() - 0.5) * 0.45;
      const dropY = 1.05 + Math.random() * 0.65;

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
    const lanes = [-1.05, -0.52, 0, 0.52, 1.05];
    return lanes.map((xStart, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xStart, -0.24, 0.33),
        new THREE.Vector3(xStart * 1.04, -0.42, 0.72),
        new THREE.Vector3(
          xStart * 1.12 + (idx % 2 === 0 ? 0.08 : -0.08),
          -0.82,
          1.25
        ),
        new THREE.Vector3(xStart * 1.2, -1.35, 1.85),
      ]);
      return new THREE.TubeGeometry(curve, 36, 0.022, 8, false);
    });
  }, []);

  useEffect(() => {
    return () => {
      ribbonGeometries.forEach((geom) => geom.dispose());
    };
  }, [ribbonGeometries]);

  useFrame((state) => {
    const clamped = Math.min(1, Math.max(0, intensity));
    const time = reducedMotion ? 0.5 : state.clock.getElapsedTime();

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
        arr[i * 3 + 1] = -0.24 - t * t * s.dropY;
        arr[i * 3 + 2] = 0.33 + arc * 1.45 + t * 0.35;
      }

      attr.needsUpdate = true;
    }

    ribbonRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const pulse = reducedMotion
        ? 0.75
        : 0.55 + 0.45 * Math.sin(time * 2.2 - idx * 0.7);
      mat.opacity = clamped * 0.34 * pulse;
      mesh.position.y = reducedMotion
        ? 0
        : Math.sin(time * 1.4 + idx) * 0.03;
    });
  });

  if (intensity <= 0.02) return null;

  return (
    <group>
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
          size={deviceTier === "mobile" ? 0.12 : 0.14}
          map={mistTexture ?? undefined}
          vertexColors
          transparent
          opacity={Math.min(0.8, intensity * 0.8)}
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
            opacity={intensity * 0.28}
            depthWrite={false}
            blending={THREE.NormalBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
