"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { easeBetween, SHOWROOM } from "@/components/animations/scrollTimelines";
import { createAirflowRibbonMaterial } from "./shaders";
import type { ACCoolingMode } from "./ACFan";

export type ACLouverAngle = "auto" | "high" | "direct";

const PARTICLE_COUNTS: Record<"mobile" | "desktop", number> = {
  mobile: 21,
  desktop: 45,
};
const MAX_PARTICLE_COUNT = Math.max(PARTICLE_COUNTS.mobile, PARTICLE_COUNTS.desktop);

interface AirflowProps {
  progressRef: MutableRefObject<number>;
  powerOn: boolean;
  coolingMode: ACCoolingMode;
  louverAngle: ACLouverAngle;
  manualExplode: boolean;
  deviceTier?: "mobile" | "desktop";
}

export default function Airflow({
  progressRef, powerOn, coolingMode, louverAngle, manualExplode, deviceTier = "desktop",
}: AirflowProps) {
  const flow = useRef<THREE.Group>(null!);
  const particles = useRef<THREE.Points>(null!);
  const particleMaterial = useRef<THREE.PointsMaterial>(null!);
  const count = PARTICLE_COUNTS[deviceTier];

  const ribbons = useMemo(() => {
    const lanes = deviceTier === "mobile" ? [-0.98, 0, 0.98] : [-1.20, -0.61, 0, 0.61, 1.20];
    return lanes.map((origin, index) => {
      const geometry = new THREE.PlaneGeometry(1, 1, deviceTier === "mobile" ? 20 : 36, 6);
      const vertices = geometry.getAttribute("position");
      const uv = geometry.getAttribute("uv");
      for (let i = 0; i < vertices.count; i++) {
        const distance = uv.getX(i);
        const edge = uv.getY(i) - 0.5;
        vertices.setXYZ(
          i,
          origin * (1 + distance * 0.8) + edge * (0.11 + distance * 0.83),
          -0.22 * distance - 1.02 * distance * distance + edge * 0.10,
          distance * 2.1
        );
      }
      geometry.computeVertexNormals();
      const material = createAirflowRibbonMaterial({
        deepColor: "#75a6bb", lightColor: "#c1dfe8", phaseOffset: index * 0.87,
      });
      return { geometry, material };
    });
  }, [deviceTier]);

  // Keep a fixed-size BufferAttribute so responsive transitions between mobile and
  // desktop never resize an existing WebGL buffer attribute.
  const particleGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const attribute = new THREE.BufferAttribute(new Float32Array(MAX_PARTICLE_COUNT * 3), 3);
    attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", attribute);
    geometry.setDrawRange(0, MAX_PARTICLE_COUNT);
    return geometry;
  }, []);

  useEffect(() => {
    particleGeometry.setDrawRange(0, count);
  }, [count, particleGeometry]);

  useEffect(() => () => particleGeometry.dispose(), [particleGeometry]);

  useEffect(() => () => {
    for (const { geometry, material } of ribbons) {
      geometry.dispose();
      material.dispose();
    }
  }, [ribbons]);

  useFrame(() => {
    const p = progressRef.current;
    const speed = coolingMode === "quiet" ? 0.68 : coolingMode === "turbo" ? 1.25 : 1;
    const intensity = powerOn && !manualExplode
      ? easeBetween(p, SHOWROOM.airflow, 0.927) * (1 - easeBetween(p, .948, .998)) * speed * 0.63
      : 0;
    flow.current.visible = intensity > 0.005;
    if (!flow.current.visible) return;

    const pitch = louverAngle === "high" ? -0.18 : louverAngle === "direct" ? 0.16 : 0;
    flow.current.rotation.x = pitch;
    const t = (p - SHOWROOM.airflow) * 26 * speed;
    for (const { material } of ribbons) {
      material.uniforms.uTime.value = t;
      material.uniforms.uIntensity.value = intensity;
      material.uniforms.uFlowSpeed.value = speed;
    }

    particleGeometry.setDrawRange(0, count);
    particleMaterial.current.opacity = intensity * 0.27;
    const position = particleGeometry.getAttribute("position") as THREE.BufferAttribute;
    for (let index = 0; index < count; index++) {
      const origin = ((index * 0.6180339) % 1 - 0.5) * 2.62;
      const distance = (index / count + t * (0.09 + index % 5 * 0.014)) % 1;
      position.setXYZ(index,
        origin * (1 + 0.62 * distance) + Math.sin(t * 1.4 + index) * distance * 0.08,
        -0.22 * distance - 1.02 * distance * distance,
        distance * 2.1);
    }
    position.needsUpdate = true;
  });

  return (
    <group name="DischargeAirflow" ref={flow} position={[0, -0.26, 0.35]} visible={false}>
      {ribbons.map(({ geometry, material }, index) => (
        <mesh key={`${deviceTier}-${index}`} geometry={geometry} material={material} />
      ))}
      <points ref={particles} geometry={particleGeometry} frustumCulled={false}>
        <pointsMaterial ref={particleMaterial} color="#cae4ec" transparent depthWrite={false} size={0.022} opacity={0} />
      </points>
    </group>
  );
}
