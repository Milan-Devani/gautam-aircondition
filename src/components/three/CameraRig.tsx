"use client";

import { useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  progressRef: MutableRefObject<number>;
  dragOffsetRef: MutableRefObject<{ yaw: number; pitch: number }>;
  isMobile?: boolean;
  isTablet?: boolean;
  reducedMotion?: boolean;
}

/**
 * Scroll-choreographed 7-milestone camera choreography (0% -> 100%)
 * layered cleanly with pointer drag inspection and subtle desktop parallax.
 */
export default function CameraRig({
  progressRef,
  dragOffsetRef,
  isMobile = false,
  isTablet = false,
  reducedMotion = false,
}: CameraRigProps) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(0, -0.06, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(0, 0.14, 4.45), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, -0.1, 0), []);

  useFrame((state, delta) => {
    const p = reducedMotion
      ? 0.52
      : Math.min(Math.max(progressRef.current, 0), 1);

    const baseZ = isMobile ? 4.65 : isTablet ? 4.5 : 4.45;

    if (p < 0.15) {
      // 0% -> 15%: Initial dark architectural studio appearance & slow approach
      const t = p / 0.15;
      desiredPos.set(
        THREE.MathUtils.lerp(0, 0.24, t),
        THREE.MathUtils.lerp(0.16, 0.08, t),
        THREE.MathUtils.lerp(baseZ + 0.35, baseZ - 0.1, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.04, -0.09, t), 0);
    } else if (p < 0.32) {
      // 15% -> 32%: Product reveal sweep & panel opening
      const t = (p - 0.15) / 0.17;
      desiredPos.set(
        THREE.MathUtils.lerp(0.24, -0.34, t),
        THREE.MathUtils.lerp(0.08, -0.02, t),
        THREE.MathUtils.lerp(baseZ - 0.1, baseZ - 0.48, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.09, -0.16, t), 0.1);
    } else if (p < 0.52) {
      // 32% -> 52%: Mechanical louver sweep & cooling activation
      const t = (p - 0.32) / 0.2;
      desiredPos.set(
        THREE.MathUtils.lerp(-0.34, 0.14, t),
        THREE.MathUtils.lerp(-0.02, -0.12, t),
        THREE.MathUtils.lerp(baseZ - 0.48, baseZ - 0.32, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.16, -0.26, t), 0.18);
    } else if (p < 0.74) {
      // 52% -> 74%: Follow GLSL airflow ribbons & transition into sunlit room
      const t = (p - 0.52) / 0.22;
      desiredPos.set(
        THREE.MathUtils.lerp(0.14, -0.16, t),
        THREE.MathUtils.lerp(-0.12, -0.24, t),
        THREE.MathUtils.lerp(baseZ - 0.32, baseZ + 0.05, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.26, -0.4, t), 0.22);
    } else {
      // 74% -> 100%: Exploded engineering inspection angle (pulls slightly back for separated layers)
      const t = (p - 0.74) / 0.26;
      desiredPos.set(
        THREE.MathUtils.lerp(-0.16, 0.58, t),
        THREE.MathUtils.lerp(-0.24, 0.12, t),
        THREE.MathUtils.lerp(baseZ + 0.05, baseZ + 0.55, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.4, -0.06, t), 0.12);
    }

    // Apply clamped interactive drag orbital rotation + subtle pointer parallax
    const { yaw, pitch } = dragOffsetRef.current;
    desiredPos.x += yaw * 2.2;
    desiredPos.y += pitch * 1.4;

    if (!isMobile && !reducedMotion) {
      desiredPos.x += state.pointer.x * 0.16;
      desiredPos.y += state.pointer.y * 0.08;
    }

    const damping = reducedMotion ? 14 : 6.4;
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
