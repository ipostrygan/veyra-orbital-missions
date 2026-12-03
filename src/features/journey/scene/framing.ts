import { SPHERE } from "../config";

export const FOV = 30;

/**
 * Camera distance at which a unit sphere's silhouette spans `SPHERE` of the
 * viewport. A sphere seen from d subtends asin(1/d), which projects to
 * tan(asin(1/d)) / tan(fov / 2) of the half-height; solved for d.
 */
export function sphereDistance(width: number, height: number, fov = FOV): number {
  const diameter = Math.min(SPHERE.vw * width, SPHERE.vh * height);
  const k = (diameter / Math.max(height, 1)) * Math.tan((fov * Math.PI) / 360);
  return 1 / Math.sin(Math.atan(k));
}
