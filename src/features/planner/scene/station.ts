import type { SuiteId } from "@/domain/mission"

type Triple = readonly [number, number, number]

/**
 * The station's frame: x along the direction of flight, y away from Earth
 * (zenith), z across. Units are Earth radii; the station is drawn about a
 * thousand times life size so it reads at globe scale.
 */
export type SuiteModule = {
  readonly shape: "dome" | "ring" | "deck"
  readonly position: Triple
  readonly rotation: Triple
  /** Where the camera sits for this suite, relative to the module, in the station's frame. */
  readonly camera: Triple
}

export const suiteModules: Record<SuiteId, SuiteModule> = {
  // Under the core, open to the planet: seen from beside and a little below.
  dome: { shape: "dome", position: [0.006, -0.0032, 0], rotation: [0, 0, 0], camera: [0.1, -0.03, 0.15] },
  // A ring of windows around the core, all facing the horizon: seen side-on.
  window: { shape: "ring", position: [-0.0085, 0, 0], rotation: [0, Math.PI / 2, 0], camera: [-0.07, 0.045, 0.16] },
  // A flat deck on top, facing deep space: seen from above and behind.
  deck: { shape: "deck", position: [0.0065, 0.0042, 0], rotation: [0, 0, 0], camera: [-0.11, 0.13, 0.06] },
}
