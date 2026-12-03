"use client";

import type { RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { type Camera, Vector3 } from "three";
import { landingSite, launchSite, toVector } from "../utils/orbit";
import type { Track } from "./track";

const LAUNCH = new Vector3(...toVector(launchSite));
const LANDING = new Vector3(...toVector(landingSite));
/** A hair under the surface, so a point on the ground doesn't hide itself. */
const OCCLUDER = 0.995;

const scratch = { ray: new Vector3(), screen: new Vector3() };

/** Whether the planet stands between the camera and `point`. */
function hiddenByPlanet(camera: Vector3, point: Vector3): boolean {
  const ray = scratch.ray.copy(point).sub(camera);
  const a = ray.dot(ray);
  const b = 2 * camera.dot(ray);
  const c = camera.dot(camera) - OCCLUDER * OCCLUDER;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return false;
  const entry = (-b - Math.sqrt(discriminant)) / (2 * a);
  return entry > 0 && entry < 1;
}

function place(element: HTMLElement | null, point: Vector3, camera: Camera, width: number, height: number): void {
  if (!element) return;
  const screen = scratch.screen.copy(point).project(camera);
  const visible = screen.z < 1 && !hiddenByPlanet(camera.position, point);
  element.style.transform = `translate3d(${((screen.x + 1) / 2) * width}px, ${((1 - screen.y) / 2) * height}px, 0)`;
  element.style.opacity = visible ? "1" : "0";
}

type LabelProjectorProps = {
  readonly launch: RefObject<HTMLDivElement | null>;
  readonly landing: RefObject<HTMLDivElement | null>;
  readonly station: RefObject<HTMLDivElement | null>;
  readonly track: RefObject<Track>;
};

/**
 * Pins the DOM labels to their points every frame (no React renders), and
 * hides each one while it is behind the planet.
 */
export function LabelProjector({ launch, landing, station, track }: LabelProjectorProps) {
  useFrame(({ camera, size }) => {
    place(launch.current, LAUNCH, camera, size.width, size.height);
    place(landing.current, LANDING, camera, size.width, size.height);
    place(station.current, track.current.position, camera, size.width, size.height);
  });
  return null;
}
