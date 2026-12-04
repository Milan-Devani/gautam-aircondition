"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  scrollProgress: number;
  isMobile?: boolean;
  isTablet?: boolean;
  reducedMotion?: boolean;
}

/**
 * Scroll-choreographed 5-stage camera movement with subtle desktop pointer parallax.
 */
export default function CameraRig({
  scrollProgress,
  isMobile = false,
  isTablet = false,
  reducedMotion = false,
}: CameraRigProps) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(0, -0.05, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(0, 0.15, 6.2), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, -0.3, 0), []);

  useFrame((state, delta) => {
    const p = reducedMotion
      ? 0.45
      : Math.min(Math.max(scrollProgress, 0), 1);

    const baseZ = isMobile ? 7.4 : isTablet ? 6.8 : 6.2;

    if (p < 0.25) {
      // Stage 1: Initial closed hero presentation
      const t = p / 0.25;
      desiredPos.set(
        THREE.MathUtils.lerp(0, 0.45, t),
        THREE.MathUtils.lerp(0.18, 0.08, t),
        THREE.MathUtils.lerp(baseZ, baseZ - 0.85, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.3, -0.3, t), 0);
    } else if (p < 0.55) {
      // Stage 2 & 3: Closer depth inspection as front panel opens & fan activates
      const t = (p - 0.25) / 0.3;
      desiredPos.set(
        THREE.MathUtils.lerp(0.45, -0.35, t),
        THREE.MathUtils.lerp(0.08, -0.06, t),
        THREE.MathUtils.lerp(baseZ - 0.85, baseZ - 1.15, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.3, -0.38, t), 0.15);
    } else if (p < 0.82) {
      // Stage 4: Pull back slightly to frame volumetric cool airflow ribbons
      const t = (p - 0.55) / 0.27;
      desiredPos.set(
        THREE.MathUtils.lerp(-0.35, 0.12, t),
        THREE.MathUtils.lerp(-0.06, -0.2, t),
        THREE.MathUtils.lerp(baseZ - 1.15, baseZ - 0.45, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.38, -0.48, t), 0.35);
    } else {
      // Stage 5: Follow descending airflow smoothly toward next section
      const t = (p - 0.82) / 0.18;
      desiredPos.set(
        THREE.MathUtils.lerp(0.12, 0, t),
        THREE.MathUtils.lerp(-0.2, -0.45, t),
        THREE.MathUtils.lerp(baseZ - 0.45, baseZ + 0.1, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.48, -0.65, t), 0.25);
    }

    // Subtle pointer parallax on non-touch viewports
    if (!isMobile && !reducedMotion) {
      desiredPos.x += state.pointer.x * 0.22;
      desiredPos.y += state.pointer.y * 0.12;
    }

    const damping = reducedMotion ? 12 : 4.5;
    const dt = Math.min(delta, 0.05);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, damping, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, damping, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, damping, dt);

    lookTarget.x = THREE.MathUtils.damp(lookTarget.x, desiredLook.x, damping, dt);
    lookTarget.y = THREE.MathUtils.damp(lookTarget.y, desiredLook.y, damping, dt);
    lookTarget.z = THREE.MathUtils.damp(lookTarget.z, desiredLook.z, damping, dt);

    camera.lookAt(lookTarget);
  });

  return null;
}
