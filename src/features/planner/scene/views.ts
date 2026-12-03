import { MathUtils, Vector3 } from "three";
import type { SuiteId } from "@/domain/mission";
import { add, landingSite, launchSite, normalize, toVector } from "../utils/orbit";
import { suiteModules } from "./station";
import type { Track } from "./track";

/** What the camera looks at: the whole route on the globe, or the chosen suite up close. */
export type View = "route" | "station";

export type Pose = { readonly position: Vector3; readonly target: Vector3 };

export const FOV = 30;
/** Share of the narrower half-angle of view the globe fills in the route view. */
const ROUTE_FILL = 0.86;
/** How much farther out the scene starts, to settle in as it appears. */
const ENTRANCE = 1.7;

/** Over the American Southwest, tipped north so the orbit's arc reads above the pad. */
const ROUTE_DIRECTION = new Vector3(
  ...normalize(add(toVector(launchSite), toVector(landingSite), [0, 0.45, 0])),
);

/** Distance at which the globe fills `ROUTE_FILL` of the frame's shorter side. */
function routeDistance(aspect: number): number {
  const halfVertical = MathUtils.degToRad(FOV / 2);
  const halfHorizontal = Math.atan(Math.tan(halfVertical) * aspect);
  return 1 / Math.sin(ROUTE_FILL * Math.min(halfVertical, halfHorizontal));
}

/** Writes the pose for `view` into `out`. Station poses follow the station, so call it every frame. */
export function poseFor(view: View, suite: SuiteId, track: Track, aspect: number, out: Pose): void {
  if (view === "route") {
    out.target.set(0, 0, 0);
    out.position.copy(ROUTE_DIRECTION).multiplyScalar(routeDistance(aspect));
    return;
  }
  const { position, forward, up, side } = track;
  const placement = suiteModules[suite];
  // A narrow frame needs the camera farther back to keep the module's width.
  const back = Math.max(1, 1 / aspect);
  out.target
    .copy(position)
    .addScaledVector(forward, placement.position[0])
    .addScaledVector(up, placement.position[1])
    .addScaledVector(side, placement.position[2]);
  out.position
    .copy(out.target)
    .addScaledVector(forward, placement.camera[0] * back)
    .addScaledVector(up, placement.camera[1] * back)
    .addScaledVector(side, placement.camera[2] * back);
}

export function entrancePosition(aspect: number): Vector3 {
  return ROUTE_DIRECTION.clone().multiplyScalar(routeDistance(aspect) * ENTRANCE);
}
