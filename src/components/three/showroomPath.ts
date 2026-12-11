import { Matrix4, Quaternion, Vector3 } from "three";
import { clamp01 } from "@/components/animations/scrollTimelines";

export type Point = [number, number, number];
export type ShowroomKey = [progress: number, position: Point, lookAt: Point, horizontalFov: number];

// One metre-based route. The glazing is at z=0 and the featured wall unit is at x=-3.88.
export const SPLIT_POSITION: Point = [-3.87, 2.06, -7.55];
const keys: ShowroomKey[] = [
  [0, [0.03, 1.78, 9.65], [0, 2.01, 0], 60],
  [.07, [0.01, 1.76, 7.12], [0.03, 1.95, -1.7], 61],
  [.14, [.02, 1.70, 3.78], [.05, 1.77, -4.1], 64],
  [.20, [.04, 1.67, .45], [.07, 1.59, -9.4], 66],
  [.254, [.15, 1.66, -1.16], [-1.55, 1.81, -5.4], 66],
  [.31, [.16, 1.74, -2.37], [-3.45, 2.73, -3.30], 62],
  [.366, [.12, 1.76, -4.43], [-3.74, 2.01, -5.34], 61],
  [.422, [.11, 1.73, -6.64], [-3.72, 1.89, -7.57], 59],
  [.487, [.03, 1.61, -8.79], [-3.73, 1.29, -9.77], 59],
  [.531, [-.42, 1.72, -8.71], [-3.72, 1.75, -8.62], 57],
  [.594, [-1.39, 1.94, -7.66], [-3.64, 2.03, -7.64], 56],
  [.653, [-1.60, 2.02, -7.54], [-3.65, 1.99, -7.55], 56],
  [.735, [-1.59, 2.03, -7.28], [-3.68, 2.16, -7.51], 57],
  [.793, [-1.58, 1.91, -7.24], [-3.62, 2.08, -7.56], 57],
  [.855, [-1.57, 1.86, -7.22], [-3.56, 1.95, -7.56], 59],
  [.936, [-.55, 1.70, -7.19], [-3.11, 1.68, -7.69], 63],
  [1, [.29, 1.59, -7.06], [-2.75, 1.62, -7.78], 65],
];
const up = new Vector3(0, 1, 0);
const rotationMatrix = new Matrix4();

function log(q: Quaternion) {
  const v = new Vector3(q.x, q.y, q.z);
  const length = v.length();
  return length < 1e-7 ? v : v.multiplyScalar(Math.atan2(length, q.w) / length);
}

function exp(v: Vector3) {
  const length = v.length();
  const multiplier = length < 1e-7 ? 1 : Math.sin(length) / length;
  return new Quaternion(v.x * multiplier, v.y * multiplier, v.z * multiplier, Math.cos(length));
}

export interface ShowroomPose {
  position: Vector3;
  orientation: Quaternion;
  horizontalFov: number;
}

export function createShowroomPath(route: ShowroomKey[] = keys) {
  const frames = route.map(([progress, position, look, lens]) => {
    const point = new Vector3(...position);
    const orient = new Quaternion().setFromRotationMatrix(
      rotationMatrix.lookAt(point, new Vector3(...look), up)
    );
    return { progress, point, orient, lens };
  });

  for (let i = 1; i < frames.length; i++) {
    const q = frames[i].orient;
    if (q.dot(frames[i - 1].orient) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
  }

  const tangents = frames.map((frame, i) => {
    const previous = frames[Math.max(0, i - 1)];
    const next = frames[Math.min(frames.length - 1, i + 1)];
    const span = next.progress - previous.progress;
    const inverse = frame.orient.clone().invert();
    const control = log(inverse.clone().multiply(previous.orient))
      .add(log(inverse.clone().multiply(next.orient))).multiplyScalar(-.25);
    return {
      velocity: next.point.clone().sub(previous.point).multiplyScalar(1 / span),
      zoom: (next.lens - previous.lens) / span,
      orient: frame.orient.clone().multiply(exp(control)),
    };
  });

  // Each camera gets its own scratch quaternions. Sampling allocates nothing per frame.
  const a = new Quaternion();
  const b = new Quaternion();
  const position = new Vector3();
  const orientation = new Quaternion();
  const result: ShowroomPose = { position, orientation, horizontalFov: 60 };

  return (progress: number) => {
    const p = clamp01(progress);
    const next = frames.findIndex((frame, i) => i > 0 && p <= frame.progress);
    const right = next < 0 ? frames.length - 1 : next;
    const left = right - 1;
    const start = frames[left];
    const end = frames[right];
    const duration = end.progress - start.progress;
    const t = (p - start.progress) / duration;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h01 = -2 * t3 + 3 * t2;
    const h10 = (t3 - 2 * t2 + t) * duration;
    const h11 = (t3 - t2) * duration;

    position.copy(start.point).multiplyScalar(h00).addScaledVector(end.point, h01)
      .addScaledVector(tangents[left].velocity, h10).addScaledVector(tangents[right].velocity, h11);

    a.slerpQuaternions(start.orient, end.orient, t);
    b.slerpQuaternions(tangents[left].orient, tangents[right].orient, t);
    orientation.slerpQuaternions(a, b, 2 * t * (1 - t));
    result.horizontalFov = start.lens * h00 + end.lens * h01
      + tangents[left].zoom * h10 + tangents[right].zoom * h11;
    return result;
  };
}
