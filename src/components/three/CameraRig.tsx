"use client";

import { useMemo, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  progressRef: MutableRefObject<number>;
  isMobile?: boolean;
  isTablet?: boolean;
  reducedMotion?: boolean;
}

/**
 * Scroll-choreographed 5-stage camera movement with subtle desktop pointer parallax.
 */
export default function CameraRig({
  progressRef,
  isMobile = false,
  isTablet = false,
  reducedMotion = false,
}: CameraRigProps) {
  const { camera } = useThree();
  const lookTarget = useMemo(() => new THREE.Vector3(0, -0.08, 0), []);
  const desiredPos = useMemo(() => new THREE.Vector3(0, 0.18, 6.2), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, -0.18, 0), []);

  useFrame((state, delta) => {
    const p = reducedMotion
      ? 0.56
      : Math.min(Math.max(progressRef.current, 0), 1);

    const baseZ = isMobile ? 4.65 : isTablet ? 4.5 : 4.45;

    if (p < 0.2) {
      // Stage 1: Initial closed hero presentation
      const t = p / 0.2;
      desiredPos.set(
        THREE.MathUtils.lerp(0, 0.2, t),
        THREE.MathUtils.lerp(0.14, 0.06, t),
        THREE.MathUtils.lerp(baseZ, baseZ - 0.28, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.1, -0.14, t), 0);
    } else if (p < 0.44) {
      // Stage 2: Move closer & angle slightly to inspect panel and wing opening
      const t = (p - 0.2) / 0.24;
      desiredPos.set(
        THREE.MathUtils.lerp(0.2, -0.24, t),
        THREE.MathUtils.lerp(0.06, -0.02, t),
        THREE.MathUtils.lerp(baseZ - 0.28, baseZ - 0.48, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.14, -0.2, t), 0.12);
    } else if (p < 0.7) {
      // Stage 3: Middle scroll — frame louvers opening & cooling blue mist emergence
      const t = (p - 0.44) / 0.26;
      desiredPos.set(
        THREE.MathUtils.lerp(-0.24, 0.1, t),
        THREE.MathUtils.lerp(-0.02, -0.1, t),
        THREE.MathUtils.lerp(baseZ - 0.48, baseZ - 0.28, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.2, -0.28, t), 0.22);
    } else if (p < 0.88) {
      // Stage 4: Full opening cinematic framing
      const t = (p - 0.7) / 0.18;
      desiredPos.set(
        THREE.MathUtils.lerp(0.1, 0.04, t),
        THREE.MathUtils.lerp(-0.1, -0.18, t),
        THREE.MathUtils.lerp(baseZ - 0.28, baseZ - 0.08, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.28, -0.38, t), 0.26);
    } else {
      // Stage 5: Follow descending cool airstream cleanly toward #about
      const t = (p - 0.88) / 0.12;
      desiredPos.set(
        THREE.MathUtils.lerp(0.04, 0, t),
        THREE.MathUtils.lerp(-0.18, -0.32, t),
        THREE.MathUtils.lerp(baseZ - 0.08, baseZ + 0.15, t)
      );
      desiredLook.set(0, THREE.MathUtils.lerp(-0.38, -0.52, t), 0.2);
    }

    if (!isMobile && !reducedMotion) {
      desiredPos.x += state.pointer.x * 0.2;
      desiredPos.y += state.pointer.y * 0.1;
    }

    const damping = reducedMotion ? 14 : 6.2;
    const dt = Math.min(delta, 0.05);

    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      desiredPos.x,
      damping,
      dt
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      desiredPos.y,
      damping,
      dt
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      desiredPos.z,
      damping,
      dt
    );

    lookTarget.x = THREE.MathUtils.damp(lookTarget.x, desiredLook.x, damping, dt);
    lookTarget.y = THREE.MathUtils.damp(lookTarget.y, desiredLook.y, damping, dt);
    lookTarget.z = THREE.MathUtils.damp(lookTarget.z, desiredLook.z, damping, dt);

    camera.lookAt(lookTarget);
  });

  return null;
}
