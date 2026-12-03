"use client";

import { type RefObject, use, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Group, MathUtils, MeshBasicMaterial } from "three";
import type { JourneyProgress } from "../utils/progress";
import { createRingGeometry, loadRingText } from "./ringText";

type RingSpec = {
  /** Centre line, in sphere radii. */
  readonly radius: number;
  /** Also the text's height. */
  readonly width: number;
  /** Radians per second; the sign sets the direction. */
  readonly speed: number;
  readonly opacity: number;
};

/** Inner rings are brighter and faster; outer ones larger, slower and fainter. */
const RINGS: readonly RingSpec[] = [
  { radius: 1.2, width: 0.08, speed: 0.11, opacity: 0.7 },
  { radius: 1.36, width: 0.055, speed: -0.075, opacity: 0.36 },
  { radius: 1.56, width: 0.1, speed: 0.05, opacity: 0.5 },
  { radius: 1.8, width: 0.065, speed: -0.09, opacity: 0.28 },
  { radius: 2.08, width: 0.13, speed: 0.032, opacity: 0.18 },
];

type Pose = { readonly tilt: number; readonly roll: number };

/**
 * One pose per chapter. Tilt is about X: near -π/2 the rings lie flat
 * around the sphere (here seen from about 25° above, so the text still
 * reads); at 0 they face the camera.
 */
const POSES: readonly Pose[] = [
  { tilt: -1.16, roll: 0.06 },
  { tilt: -0.1, roll: 0.14 },
  { tilt: -1.08, roll: -0.34 },
  { tilt: 0, roll: 0 },
];

/**
 * Each ring starts a hand-over this much (in chapters) after the one inside
 * it, so a pose change ripples outward; all of them land together.
 */
const LAG = 0.07;
const SPREAD = LAG * (RINGS.length - 1);
/** Extra turn per chapter of scroll, on top of the steady spin. */
const SCROLL_SPIN = 4;

function poseAt(chapter: number, ring: number): Pose {
  const clamped = MathUtils.clamp(chapter, 0, POSES.length - 1);
  const index = Math.min(Math.floor(clamped), POSES.length - 2);
  const from = POSES[index]!;
  const to = POSES[index + 1]!;
  const t = MathUtils.clamp((clamped - index - ring * LAG) / (1 - SPREAD), 0, 1);
  return { tilt: MathUtils.lerp(from.tilt, to.tilt, t), roll: MathUtils.lerp(from.roll, to.roll, t) };
}

type TextRingsProps = {
  readonly segments: number;
  readonly progress: RefObject<JourneyProgress>;
};

/** Concentric rings of mono text around the sphere, each turning its own way. */
export function TextRings({ segments, progress }: TextRingsProps) {
  const { texture, aspect } = use(loadRingText());
  const rolls = useRef<(Group | null)[]>([]);
  const tilts = useRef<(Group | null)[]>([]);
  const spins = useRef<(Group | null)[]>([]);
  const elapsed = useRef(0);

  const rings = useMemo(
    () =>
      RINGS.map((spec) => ({
        spec,
        geometry: createRingGeometry(spec.radius, spec.width, aspect, segments),
        material: new MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: spec.opacity,
          side: DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      })),
    [texture, aspect, segments],
  );

  useEffect(
    () => () => {
      for (const ring of rings) {
        ring.geometry.dispose();
        ring.material.dispose();
      }
    },
    [rings],
  );

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const { chapter, position } = progress.current;
    RINGS.forEach((spec, index) => {
      const pose = poseAt(chapter, index);
      const roll = rolls.current[index];
      const tilt = tilts.current[index];
      const spin = spins.current[index];
      if (roll) roll.rotation.z = pose.roll;
      if (tilt) tilt.rotation.x = pose.tilt;
      if (spin) spin.rotation.z = spec.speed * (elapsed.current + position * SCROLL_SPIN) + index * 1.3;
    });
  });

  return (
    <>
      {rings.map(({ spec, geometry, material }, index) => (
        <group
          key={spec.radius}
          ref={(node) => {
            rolls.current[index] = node;
          }}
        >
          <group
            ref={(node) => {
              tilts.current[index] = node;
            }}
          >
            <group
              ref={(node) => {
                spins.current[index] = node;
              }}
            >
              {/* Drawn after the sphere, so its far half hides behind it. */}
              <mesh geometry={geometry} material={material} renderOrder={1} />
            </group>
          </group>
        </group>
      ))}
    </>
  );
}
