import { cn } from "@/lib/cn";
import { MapLabel } from "./MapLabel";
import type { Suite } from "@/domain/mission";
import {
  add,
  arcPoint,
  cross,
  ascentArc,
  dot,
  FIRST_PASS_MS,
  formatLatLon,
  landingSite,
  launchSite,
  normalize,
  orbitPoint,
  returnArc,
  scale,
  type Site,
  stationPosition,
  toVector,
  type Vec3,
} from "./utils/orbit";

/*
 * The orbit as a flat chart: an orthographic view of the globe with its
 * graticule, the ground track, the route and the three places that matter.
 * It is the scene's first frame (server-rendered), its fallback without
 * WebGL, and the whole visual with reduced motion or on low-end devices.
 * Everything is computed once, at module load, from the same orbit model
 * as the 3D scene, frozen at the first launch.
 */

const SIZE = 400;
const RADIUS = 230;
const CENTRE = SIZE / 2;

/** Four minutes after the first pass over Mojave: the station just downrange of the pad. */
const STATION = stationPosition(FIRST_PASS_MS + 4 * 60_000);

/** Looking down on the route, tipped north a little so the orbit's arc reads. */
const VIEW = normalize(add(toVector(launchSite), toVector(landingSite), normalize(STATION), [0, 0.6, 0]));
const NORTH = normalize(add([0, 1, 0], scale(VIEW, -VIEW[1])));
const EAST = cross(NORTH, VIEW);

type Point = { readonly x: number; readonly y: number; readonly visible: boolean };

function project(p: Vec3): Point {
  const depth = dot(p, VIEW);
  const hidden = depth < 0 && dot(p, p) - depth * depth < 1;
  return { x: CENTRE + dot(p, EAST) * RADIUS, y: CENTRE - dot(p, NORTH) * RADIUS, visible: !hidden };
}

const round = (value: number): number => Math.round(value * 10) / 10;

/** An SVG path through the visible stretches of a sampled curve. */
function visiblePath(points: readonly Point[]): string {
  let path = "";
  let drawing = false;
  for (const point of points) {
    if (!point.visible) {
      drawing = false;
      continue;
    }
    path += `${drawing ? "L" : "M"}${round(point.x)} ${round(point.y)}`;
    drawing = true;
  }
  return path;
}

const range = (from: number, to: number, step: number): number[] =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);

const graticule = [
  ...range(-60, 60, 30).map((lat) => range(-180, 180, 3).map((lon) => project(toVector({ lat, lon })))),
  ...range(-180, 150, 30).map((lon) => range(-90, 90, 3).map((lat) => project(toVector({ lat, lon })))),
].map(visiblePath);

const track = range(0, 239, 1)
  .map((index) => project(orbitPoint((index / 240) * Math.PI * 2, FIRST_PASS_MS)))
  .filter((point) => point.visible);

const arcs = [ascentArc(STATION), returnArc(STATION)].map((arc) =>
  range(0, 47, 1)
    .map((index) => project(arcPoint(arc, index / 47)))
    .filter((point) => point.visible),
);

// Fixed precision: full floats differ between server and browser (in the last digits and in
// how the style is written back), which breaks hydration. 0.01% is far below a pixel.
const toPercent = (value: number): string => `${((value / SIZE) * 100).toFixed(2)}%`;
const percent = (point: Point) => ({ left: toPercent(point.x), top: toPercent(point.y) });

const sites = [launchSite, landingSite].map((site: Site) => ({ site, at: project(toVector(site)) }));
const station = project(STATION);

export function OrbitChart({ suite, className }: { readonly suite: Suite; readonly className?: string }) {
  return (
    // A centred square (container units), so the labels' percentages always match the drawing.
    <div aria-hidden className={cn("absolute inset-0 grid place-items-center [container-type:size]", className)}>
      <div className="relative size-[min(100cqw,100cqh)]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full overflow-hidden" fill="none">
          <circle cx={CENTRE} cy={CENTRE} r={RADIUS} className="fill-surface stroke-hairline-strong" />
          {graticule.map((path, index) => (
            <path key={index} d={path} className="stroke-hairline" strokeWidth={0.75} />
          ))}
          {track.map((point, index) => (
            <circle key={index} cx={round(point.x)} cy={round(point.y)} r={0.8} className="fill-fg/35" />
          ))}
          {arcs.flat().map((point, index) => (
            <circle key={index} cx={round(point.x)} cy={round(point.y)} r={1} className="fill-accent/70" />
          ))}
          {[...sites.map(({ at }) => at), station].map((point, index) => (
            <g key={index}>
              <circle cx={round(point.x)} cy={round(point.y)} r={7} className="stroke-accent/40" />
              <circle cx={round(point.x)} cy={round(point.y)} r={2.5} className="fill-accent" />
            </g>
          ))}
        </svg>
        {sites.map(({ site, at }) => (
          <MapLabel
            key={site.name}
            side={site === launchSite ? "left" : "below"}
            title={`${site.role} · ${site.name}`}
            detail={formatLatLon(site)}
            style={percent(at)}
          />
        ))}
        <MapLabel title={suite.name} detail={`Facing ${suite.facing.toLowerCase()} · 408 km`} style={percent(station)} />
      </div>
    </div>
  );
}
