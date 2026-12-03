import { MathUtils, type Vector3 } from "three"
import { LIMB_TOP } from "./config"

const deg = MathUtils.degToRad

/** Limb height in normalised device coordinates (-1 bottom, 1 top). */
const LIMB = {
  /** Below the frame, before the intro hand-off raises the planet. */
  hidden: -1.4,
  /** First frame: the top ~15% arc, on the horizon light. */
  rest: 1 - 2 * LIMB_TOP,
  /** Earth fills the screen; a sliver of sky and atmosphere stays on top. */
  filled: 0.66,
} as const

/** Vertical field of view in degrees: wider on portrait so the planet still reads as a sphere. */
export function fieldOfView(aspect: number): number {
  return aspect < 1 ? 46 : 34
}

export type Framing = {
  /** Camera distance from the planet's centre, in planet radii. */
  readonly distance: number
  /** Camera pitch above the line to the planet's centre, in radians. */
  readonly pitch: number
  /** The planet's angular radius in the first frame, in radians. */
  readonly restAngularRadius: number
}

/**
 * Frames the planet (unit sphere at the origin, camera on +z) so its limb
 * lands at an exact screen height. Seen from distance d, the limb is
 * asin(1/d) above the line to the centre, so pitching the camera by
 * that angle minus the limb's angle off-axis puts it where we want it.
 *
 * `rise` (0 → 1) lifts the planet into the first frame at the hand-off.
 * `progress` (0 → 1) is the scroll: the planet grows (the camera pushes
 * toward the atmosphere) and climbs until it fills the screen. Its apparent
 * size follows the viewport's width so the arc spans edge to edge.
 */
export function frameHero(aspect: number, fovDegrees: number, rise: number, progress: number): Framing {
  const halfV = deg(fovDegrees) / 2
  const halfH = Math.atan(Math.tan(halfV) * aspect)
  // Portrait screens are narrow: a relatively larger planet keeps the arc grand.
  const restAngularRadius = MathUtils.clamp(halfH * (aspect < 1 ? 2.1 : 1.5), deg(16), deg(44))
  const filledAngularRadius = Math.min(restAngularRadius * 1.4, deg(64))

  const angularRadius = MathUtils.lerp(restAngularRadius, filledAngularRadius, progress)
  const limb = MathUtils.lerp(MathUtils.lerp(LIMB.hidden, LIMB.rest, rise), LIMB.filled, progress)

  return {
    distance: 1 / Math.sin(angularRadius),
    pitch: angularRadius - Math.atan(limb * Math.tan(halfV)),
    restAngularRadius,
  }
}

/**
 * Direction to the sun (world space). First frame: just behind the limb,
 * so the face we see is night, city lights on, with dawn on the rim. With
 * scroll it swings round to the right until the terminator crosses the
 * middle of the screen: day on the right, city lights on the left.
 */
export function sunDirection(target: Vector3, restAngularRadius: number, progress: number): Vector3 {
  const elevation = restAngularRadius - deg(4)
  const swing = MathUtils.smootherstep(progress, 0, 1)
  return target
    .set(
      MathUtils.lerp(0, 1, swing),
      MathUtils.lerp(Math.sin(elevation), 0.3, swing),
      MathUtils.lerp(-Math.cos(elevation), -0.05, swing),
    )
    .normalize()
}
