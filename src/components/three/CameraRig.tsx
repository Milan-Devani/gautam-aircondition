"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Euler, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { easeBetween } from "@/components/animations/scrollTimelines";
import { createPhotographicPath, PHOTO_RATIO, PHOTO_SPLIT_POSITION } from "./photographicPath";

export interface ProductOrbit {
  yaw: number;
  pitch: number;
  anchor: number;
  dragging: boolean;
}

export default function CameraRig({
  progressRef,
  orbitRef,
}: {
  progressRef: MutableRefObject<number>;
  orbitRef: MutableRefObject<ProductOrbit>;
}) {
  const angles = useRef({ yaw: 0, pitch: 0 });
  const path = useMemo(createPhotographicPath, []);
  const scratch = useMemo(() => ({
    rotation: new Quaternion(), pitch: new Quaternion(), euler: new Euler(),
    look: new Quaternion(), matrix: new Matrix4(), direction: new Vector3(),
    center: new Vector3(...PHOTO_SPLIT_POSITION), up: new Vector3(0,1,0),
    radial: new Vector3(),
  }), []);

  useFrame(({ camera, size }, delta) => {
    if (!(camera instanceof PerspectiveCamera) || !size.width || !size.height) return;
    const p = progressRef.current;
    const orbit = orbitRef.current;
    if (!orbit.dragging && Math.abs(p - orbit.anchor) > 0.006) {
      orbit.yaw = 0;
      orbit.pitch = 0;
    }

    const dt = Math.min(delta, 0.05);
    const anglesNow = angles.current;
    anglesNow.yaw = MathUtils.damp(anglesNow.yaw, orbit.yaw, 13, dt);
    anglesNow.pitch = MathUtils.damp(anglesNow.pitch, orbit.pitch, 13, dt);
    const cameraProgress = orbit.dragging ? orbit.anchor : p;
    const pose = path(cameraProgress);
    camera.position.copy(pose.position);
    camera.quaternion.copy(pose.orientation);

    const amount = Math.abs(anglesNow.yaw) + Math.abs(anglesNow.pitch);
    if (amount > .0001) {
      scratch.rotation.setFromEuler(scratch.euler.set(0, anglesNow.yaw, 0));
      scratch.radial.copy(pose.position).sub(scratch.center).applyQuaternion(scratch.rotation);
      scratch.direction.crossVectors(scratch.up, scratch.radial).normalize();
      scratch.pitch.setFromAxisAngle(scratch.direction, anglesNow.pitch);
      camera.position.copy(scratch.center).add(scratch.radial.applyQuaternion(scratch.pitch));
      scratch.look.setFromRotationMatrix(scratch.matrix.lookAt(camera.position, scratch.center, scratch.up));
      camera.quaternion.slerp(scratch.look, Math.min(1, amount * 7));
    }

    const ratio = size.width / size.height;
    // Reframe the narrower stage so the sign and the product's two ends stay in view on phones.
    const portraitAperture = MathUtils.lerp(1.48, 1.13, easeBetween(cameraProgress, .44, .61));
    const filmRatio = Math.max(ratio, ratio < 1.2 ? portraitAperture : PHOTO_RATIO);
    const vertical = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(pose.horizontalFov) / 2) / filmRatio));
    if (Math.abs(camera.fov - vertical) > .001) {
      camera.fov = vertical;
      camera.updateProjectionMatrix();
    }
  }, -4);

  return null;
}
