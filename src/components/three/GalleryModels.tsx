"use client";

import { useLayoutEffect, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { InstancedMesh, Matrix4 } from "three";

type Vec3 = [number, number, number];

const enamel = "#eeeee8";
const fascia = "#f8f7f2";
const seam = "#b3b6b2";
const steel = "#a7aeb1";
const graphite = "#292d30";
const blades = "#c6cac8";

function Panel({
  size, at = [0, 0, 0], radius = 0.018, color = enamel, metalness = 0,
}: {
  size: Vec3;
  at?: Vec3;
  radius?: number;
  color?: string;
  metalness?: number;
}) {
  return (
    <RoundedBox args={size} position={at} radius={radius} smoothness={3}>
      <meshStandardMaterial color={color} roughness={metalness > 0 ? 0.43 : 0.3} metalness={metalness} />
    </RoundedBox>
  );
}

function Grille({
  size, at, count, step, color = blades, tilt = 0,
}: {
  size: Vec3;
  at: Vec3;
  count: number;
  step: Vec3;
  color?: string;
  tilt?: number;
}) {
  const bars = useRef<InstancedMesh>(null);
  const [x, y, z] = step;
  useLayoutEffect(() => {
    const mesh = bars.current;
    if (!mesh) return;
    const transform = new Matrix4();
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) / 2;
      transform.makeRotationX(tilt).setPosition(x * offset, y * offset, z * offset);
      mesh.setMatrixAt(i, transform);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count, tilt, x, y, z]);

  return (
    <instancedMesh ref={bars} args={[undefined, undefined, count]} position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.48} metalness={0.12} />
    </instancedMesh>
  );
}

function Screen({ at }: { at: Vec3 }) {
  return (
    <group position={at}>
      <Panel size={[0.17, 0.077, 0.014]} radius={0.009} color="#242b2e" />
      <Panel size={[0.10, 0.028, 0.006]} at={[-0.016, 0.003, 0.008]} radius={0.003} color="#728b87" />
      <Panel size={[0.013, 0.013, 0.007]} at={[0.056, -0.009, 0.009]} radius={0.004} color="#9cb398" />
    </group>
  );
}

export function SplitUnit() {
  return (
    <group>
      {/* The open outlet runs between the front cover, side caps and lower pan. */}
      <Panel size={[3.56, 0.89, 0.29]} at={[0, 0.02, -0.239]} radius={0.087} />
      <Panel size={[3.56, 0.14, 0.63]} at={[0, 0.37, -0.03]} radius={0.049} />
      <Panel size={[3.5, 0.12, 0.62]} at={[0, -0.413, -0.023]} radius={0.047} />
      {[-1.71, 1.71].map((x) => (
        <Panel key={x} size={[0.18, 0.89, 0.69]} at={[x, 0, -0.018]} radius={0.082} />
      ))}
      <Panel size={[3.22, 0.23, 0.06]} at={[0, -0.282, 0.05]} color={graphite} />
      <Grille size={[0.028, 0.17, 0.19]} at={[0, -0.295, 0.156]} count={28} step={[0.114, 0, 0]} color="#747b7d" tilt={0.22} />
      <group position={[0, -0.32, 0.27]} rotation={[0.24, 0, 0]}>
        <Panel size={[3.21, 0.065, 0.175]} radius={0.024} color="#dbdfdb" />
        <Panel size={[3.14, 0.017, 0.022]} at={[0, 0.027, 0.067]} radius={0.007} color={fascia} />
      </group>
      <Panel size={[3.52, 0.641, 0.184]} at={[0, 0.128, 0.259]} radius={0.082} color={fascia} />
      <Panel size={[3.29, 0.015, 0.015]} at={[0, 0.362, 0.337]} radius={0.005} color="#c0c5c3" metalness={0.45} />
      <Panel size={[0.17, 0.031, 0.007]} at={[1.45, -0.116, 0.348]} radius={0.004} color="#4d5558" />
      <Grille size={[0.058, 0.014, 0.175]} at={[0, 0.446, -0.042]} count={29} step={[0.113, 0, 0]} color={seam} />
      <Panel size={[2.97, 0.39, 0.029]} at={[0, 0.027, -0.392]} color={seam} metalness={0.4} />
    </group>
  );
}

export function CassetteUnit() {
  return (
    <group>
      {/* The galvanised plenum sits above the white ceiling trim. */}
      <Panel size={[2.07, 0.65, 2.07]} at={[0, 0.22, 0]} color={steel} metalness={0.48} />
      <Panel size={[2.14, 0.075, 2.14]} at={[0, 0.55, 0]} color="#bac0c1" metalness={0.35} />
      <Panel size={[2.62, 0.15, 2.62]} at={[0, -0.18, 0]} radius={0.057} color={enamel} />
      <Panel size={[2.52, 0.075, 2.52]} at={[0, -0.266, 0]} radius={0.032} color={fascia} />
      <Panel size={[1.64, 0.036, 1.64]} at={[0, -0.31, 0]} radius={0.032} color="#b3b9b7" />
      <Panel size={[1.48, 0.021, 1.48]} at={[0, -0.333, 0]} color="#42494b" />
      <Grille size={[1.49, 0.038, 0.019]} at={[0, -0.349, 0]} count={34} step={[0, 0, 0.043]} />
      <Grille size={[0.016, 0.041, 1.49]} at={[0, -0.35, 0]} count={16} step={[0.094, 0, 0]} color="#afb5b4" />
      {[0, 1, 2, 3].map((side) => (
        <group key={side} rotation={[0, side * Math.PI / 2, 0]}>
          <Panel size={[1.85, 0.035, 0.236]} at={[0, -0.304, 1.054]} color="#262b2d" />
          <Grille size={[0.018, 0.045, 0.165]} at={[0, -0.319, 1.053]} count={13} step={[0.132, 0, 0]} color="#535b5d" />
          <group position={[0, -0.349, 1.097]} rotation={[-0.34, 0, 0]}>
            <Panel size={[1.79, 0.024, 0.1]} radius={0.009} color={enamel} />
          </group>
          <Panel size={[1.79, 0.128, 0.027]} at={[0, 0.352, 1.041]} color="#aeb5b7" metalness={0.4} />
          {[-0.86, 0.86].map((x) => (
            <Panel key={x} size={[0.13, 0.048, 0.31]} at={[x, 0.48, 1.074]} color={steel} metalness={0.63} />
          ))}
        </group>
      ))}
      <Panel size={[0.27, 0.018, 0.06]} at={[0.99, -0.312, 1.114]} radius={0.008} color="#bec6c3" />
      <Panel size={[0.12, 0.11, 0.12]} at={[0.48, 0.34, 1.097]} color="#a5834f" metalness={0.65} />
      <Panel size={[0.07, 0.085, 0.1]} at={[0.67, 0.34, 1.085]} color="#a5834f" metalness={0.65} />
    </group>
  );
}

export function PackageUnit() {
  return (
    <group>
      <Panel size={[1.59, 2.67, 0.84]} at={[0, 0, -0.082]} radius={0.041} color="#daddd8" metalness={0.14} />
      <Panel size={[1.61, 0.081, 0.91]} at={[0, 1.307, -0.046]} radius={0.026} />
      <Panel size={[1.53, 0.112, 0.87]} at={[0, -1.284, -0.034]} radius={0.023} color="#909894" metalness={0.26} />
      <Panel size={[1.54, 0.63, 0.102]} at={[0, 0.969, 0.385]} radius={0.023} color={enamel} />
      <Panel size={[1.54, 0.61, 0.102]} at={[0, -0.912, 0.384]} radius={0.021} color={enamel} />
      <Panel size={[1.54, 1.25, 0.059]} at={[0, 0.016, 0.374]} radius={0.026} color="#acb2ae" metalness={0.28} />
      <Panel size={[1.39, 1.09, 0.051]} at={[0, 0.014, 0.408]} radius={0.017} color={graphite} />
      <Grille size={[1.38, 0.021, 0.061]} at={[0, 0.012, 0.458]} count={30} step={[0, 0.034, 0]} tilt={0.4} />
      <Grille size={[0.022, 1.07, 0.022]} at={[0, 0.012, 0.489]} count={4} step={[0.3, 0, 0]} color="#bcc3bf" />
      <Panel size={[1.42, 0.025, 0.033]} at={[0, 0.229, 0.485]} color={enamel} />
      <Screen at={[0.51, 1.036, 0.445]} />
      <Panel size={[0.23, 0.045, 0.009]} at={[0.5, 0.824, 0.441]} radius={0.007} color="#718891" />
      <Panel size={[0.015, 2.39, 0.68]} at={[0.799, 0, -0.081]} radius={0.004} color="#e5e6e1" />
      <Panel size={[1.42, 2.36, 0.028]} at={[0, 0, -0.513]} color="#bbc0be" metalness={0.28} />
      <Grille size={[1.1, 0.022, 0.015]} at={[0, -0.75, -0.536]} count={11} step={[0, 0.035, 0]} color="#969e9c" />
      {[-0.67, 0.67].map((x) => (
        <Panel key={x} size={[0.17, 0.044, 0.89]} at={[x, -1.358, -0.032]} radius={0.014} color="#777d79" />
      ))}
    </group>
  );
}
