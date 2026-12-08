import { businessConfig, type BranchInfo } from "@/data/business";

export type BranchId = "ankleshwar" | "bharuch";
export interface EnquiryLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}
export interface BranchSelection {
  branchId: BranchId;
  routingMode: "manual" | "nearest";
  location?: EnquiryLocation;
}

export function getEnquiryBranch(id: unknown): BranchInfo | undefined {
  if (id !== "ankleshwar" && id !== "bharuch") return undefined;
  return businessConfig.branches.find((branch) => branch.id === id);
}

function validPoint(latitude: unknown, longitude: unknown): boolean {
  return typeof latitude === "number" && Number.isFinite(latitude) && Math.abs(latitude) <= 90 &&
    typeof longitude === "number" && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

export function isEnquiryLocation(value: unknown): value is EnquiryLocation {
  if (!value || typeof value !== "object") return false;
  const location = value as EnquiryLocation;
  return validPoint(location.latitude, location.longitude) &&
    typeof location.accuracy === "number" && Number.isFinite(location.accuracy) && location.accuracy >= 0;
}

export function hasBranchCoordinates(branches = businessConfig.branches): boolean {
  return branches.length === 2 && branches.every((branch) => validPoint(branch.latitude, branch.longitude));
}

function distanceKm(from: EnquiryLocation, to: BranchInfo): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat = radians(to.latitude! - from.latitude);
  const lng = radians(to.longitude! - from.longitude);
  const a = Math.sin(lat / 2) ** 2 + Math.cos(radians(from.latitude)) *
    Math.cos(radians(to.latitude!)) * Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

export function nearestEnquiryBranch(location: EnquiryLocation, branches = businessConfig.branches) {
  if (!isEnquiryLocation(location) || !hasBranchCoordinates(branches)) return null;
  const ranked = branches.map((branch) => ({ branch, distanceKm: distanceKm(location, branch) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const nearest = ranked[0];
  return {
    ...nearest,
    // Straight-line proximity is unreliable with a coarse fix, near the boundary,
    // or far outside the local area. Let the visitor select their service branch.
    needsManualChoice: location.accuracy > 5000 || nearest.distanceKm > 100 ||
      ranked[1].distanceKm - nearest.distanceKm <= Math.max(0.25, 2 * location.accuracy / 1000),
  };
}
