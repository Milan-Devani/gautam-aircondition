import { createShowroomPath, type Point, type ShowroomKey } from "./showroomPath";

// Optical calibration in metres and normalized image coordinates. The entrance is at z = 0.
export const EXTERIOR_ORIGIN: Point = [0, 1.56, 6.35];
export const EXTERIOR_FOCAL = 0.82;
export const PHOTO_RATIO = 16 / 9;

export const ENTRANCE = { left: 0.431, right: 0.705, top: 0.569, bottom: 0.15 };
export const ROOM = { left: -1.21, right: 2.23, ceiling: 2.95, back: -6.85 };
export const INTERIOR_ORIGIN: Point = [0.51, 1.55, -0.72];
export const INTERIOR_PRINCIPAL = [0.50, 0.488] as const;
export const INTERIOR_FOCAL = 0.59;
export const PHOTO_SPLIT_POSITION: Point = [-1.09, 2.31, -3.12];

const exteriorLens = 2 * Math.atan(0.5 / EXTERIOR_FOCAL) * 180 / Math.PI;

const route: ShowroomKey[] = [
  [0, EXTERIOR_ORIGIN, [0, EXTERIOR_ORIGIN[1], -4], exteriorLens],
  [.07, [.08, 1.56, 4.84], [.26, 1.55, -3], exteriorLens],
  [.14, [.30, 1.55, 2.81], [.49, 1.52, -4], 65],
  [.20, [.50, 1.55, .77], [.51, 1.54, -4], 63],
  [.254, [.51, 1.55, -.28], [.51, 1.55, -5], 72],
  [.31, INTERIOR_ORIGIN, [.43, 1.61, -6.5], 78],
  [.366, [.58, 1.56, -.91], [.17, 1.78, -5.7], 76],
  [.422, [.55, 1.60, -1.15], [-.52, 1.91, -4.25], 72],
  [.487, [.48, 1.71, -1.54], [-.93, 2.08, -3.54], 69],
  [.531, [.43, 1.84, -2.00], [-1.03, 2.19, -3.36], 66],
  [.594, [.31, 2.05, -2.79], [-1.08, 2.28, -3.14], 65],
  [.653, [.21, 2.23, -3.11], [-1.06, 2.30, -3.12], 63],
  [.735, [.19, 2.24, -3.05], [-1.04, 2.42, -3.12], 64],
  [.793, [.22, 2.15, -3.02], [-1.04, 2.34, -3.13], 64],
  [.855, [.29, 2.07, -2.95], [-1.03, 2.21, -3.16], 66],
  [.936, [.56, 1.88, -2.65], [-.91, 2.04, -3.36], 71],
  [1, [.74, 1.76, -2.36], [-.62, 1.95, -3.60], 75],
];

export const createPhotographicPath = () => createShowroomPath(route);
