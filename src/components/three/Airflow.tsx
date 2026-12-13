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
  coolingMode: ACCoolingMode;
  dischargeRef: MutableRefObject<{ tilt: number; aperture: number }>;
  deviceTier?: "mobile" | "desktop";
}

export default function Airflow({
  progressRef, coolingMode, dischargeRef, deviceTier = "desktop",
}: AirflowProps) {
  const flow = useRef<THREE.Group>(null!);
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
          -0.16 * distance - 0.83 * distance * distance + edge * (0.012 + distance * 0.15),
          distance * 2.2,
        );
      }
      geometry.computeVertexNormals();
      const material = createAirflowRibbonMaterial({
        deepColor: "#94b7cc", lightColor: "#def6ff", phaseOffset: index * 0.87,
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
    geometry.setAttribute("life", new THREE.BufferAttribute(new Float32Array(MAX_PARTICLE_COUNT), 1).setUsage(THREE.DynamicDrawUsage));
    return geometry;
  }, []);

  const dust = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 0 }, dpr: { value: 1 } },
    vertexShader: `
      attribute float life;
      varying float fade;
      uniform float dpr;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(3.9 * dpr / -view.z, 1.0, 4.0);
        fade = smoothstep(0.04, 0.23, life) * (1.0 - smoothstep(0.54, 0.97, life));
      }
    `,
    fragmentShader: `
      varying float fade;
      uniform float strength;
      void main() {
        float halo = 1.0 - smoothstep(0.02, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(0.60, 0.81, 0.89, halo * fade * strength);
        #include <colorspace_fragment>
      }
    `,
  }), []);

  useEffect(() => {
    particleGeometry.setDrawRange(0, count);
  }, [count, particleGeometry]);

  useEffect(() => () => {
    particleGeometry.dispose();
    dust.dispose();
  }, [dust, particleGeometry]);

  useEffect(() => () => {
    for (const { geometry, material } of ribbons) {
      geometry.dispose();
      material.dispose();
    }
  }, [ribbons]);

  useFrame(({ gl }) => {
    const p = progressRef.current;
    const speed = coolingMode === "quiet" ? 0.68 : coolingMode === "turbo" ? 1.25 : 1;
    const { tilt, aperture } = dischargeRef.current;
    const intensity = easeBetween(p, SHOWROOM.airflow, .928) * aperture *
      (1 - easeBetween(p, .977, 1) * .35) * speed;
    flow.current.visible = intensity > 0.005;
    if (!flow.current.visible) return;

    flow.current.rotation.x = tilt;
    const t = (p - SHOWROOM.airflow) * 32 * speed;
    for (const { material } of ribbons) {
      material.uniforms.uTime.value = t;
      material.uniforms.uIntensity.value = intensity;
    }

    dust.uniforms.strength.value = intensity * .29;
    dust.uniforms.dpr.value = gl.getPixelRatio();
    const position = particleGeometry.getAttribute("position") as THREE.BufferAttribute;
    const life = particleGeometry.getAttribute("life") as THREE.BufferAttribute;
    for (let index = 0; index < count; index++) {
      const origin = ((index * 0.6180339) % 1 - 0.5) * 2.62;
      const distance = (index / count + t * (0.09 + index % 5 * 0.014)) % 1;
      position.setXYZ(index,
        origin * (1 + 0.62 * distance) + Math.sin(t * 1.4 + index) * distance * 0.08,
        -0.16 * distance - 0.83 * distance * distance + Math.sin(index * 1.8) * distance * .13,
        distance * 2.2);
      life.setX(index, distance);
    }
    position.needsUpdate = true;
    life.needsUpdate = true;
  });

  return (
    <group name="DischargeAirflow" ref={flow} position={[0, -0.265, 0.34]} visible={false}>
      {ribbons.map(({ geometry, material }, index) => (
        <mesh key={`${deviceTier}-${index}`} geometry={geometry} material={material} />
      ))}
      <points geometry={particleGeometry} material={dust} frustumCulled={false} />
    </group>
  );
}
