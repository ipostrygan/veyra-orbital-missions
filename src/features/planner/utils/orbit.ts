import { formatFixed } from "@/lib/format";

/**
 * The station's orbit, the sun and the mission sites, in plain math (no
 * three.js), so the HUD and the static chart can use it without loading
 * the 3D scene.
 *
 * Frame: Earth-fixed, Earth's radius = 1, north = +y, longitude 0 on +x,
 * east toward -z. This matches how a three.js SphereGeometry wraps an
 * equirectangular map, so a point from `toVector` lands on the right spot
 * of the texture.
 *
 * Simplifications, on purpose: a circular orbit whose ground track repeats
 * (the plane doesn't drift with Earth's rotation), and a sun position good
 * to about a degree. What is real: the 92-minute period, the 51.6°
 * inclination, the sun's position for the current date and time, and
 * Earth's shadow, so "next sunrise" is when the station really leaves the
 * shadow in this model.
 */

export type Vec3 = readonly [number, number, number];
/** Degrees: latitude north positive, longitude east positive. */
export type LatLon = { readonly lat: number; readonly lon: number };

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

export const EARTH_RADIUS_KM = 6371;
export const ALTITUDE_KM = 408;
/** The orbit's radius in Earth radii, to scale. */
export const ORBIT_RADIUS = 1 + ALTITUDE_KM / EARTH_RADIUS_KM;
export const PERIOD_MS = 92 * 60_000;
export const INCLINATION_DEG = 51.6;
const INCLINATION = INCLINATION_DEG * DEG;
/** Earth's gravitational parameter, km³/s². */
const MU = 398_600.4418;
/** Swing in altitude over one orbit, km: a slightly eccentric orbit. */
const ALTITUDE_SWING_KM = 2.4;
/** First launch: the station crosses the equator northbound at this instant. */
const EPOCH_MS = Date.UTC(2031, 2, 21, 6, 0, 0);

export type Site = LatLon & { readonly name: string; readonly role: "Launch" | "Landing" };

export const launchSite: Site = { name: "Mojave", role: "Launch", lat: 35.05, lon: -118.15 };
/** White Sands Space Harbor, New Mexico: dry lakebed, built for returning spacecraft. */
export const landingSite: Site = { name: "White Sands", role: "Landing", lat: 32.94, lon: -106.42 };

/* ------------------------------------------------------------------ */
/* Vectors                                                             */
/* ------------------------------------------------------------------ */

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = (a: Vec3): number => Math.sqrt(dot(a, a));
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const normalize = (a: Vec3): Vec3 => scale(a, 1 / length(a));
export const add = (...vectors: readonly Vec3[]): Vec3 =>
  vectors.reduce<Vec3>((sum, v) => [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]], [0, 0, 0]);
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** A point at `radius` above (lat, lon). */
export function toVector({ lat, lon }: LatLon, radius = 1): Vec3 {
  const theta = (90 - lat) * DEG;
  const phi = (lon + 180) * DEG;
  return [-Math.cos(phi) * Math.sin(theta) * radius, Math.cos(theta) * radius, Math.sin(phi) * Math.sin(theta) * radius];
}

/** Along the great circle from `a` to `b` (unit vectors), t in [0, 1]. */
function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const omega = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  const sin = Math.sin(omega);
  if (sin < 1e-6) return a;
  const wa = Math.sin((1 - t) * omega) / sin;
  const wb = Math.sin(t * omega) / sin;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}

const wrapLongitude = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/* ------------------------------------------------------------------ */
/* The orbit                                                           */
/* ------------------------------------------------------------------ */

/** Earth turns once per sidereal day, degrees per millisecond. */
const EARTH_TURN = 360 / 86_164_091;
/** Where on its orbit (argument of latitude, radians) the northbound pass crosses Mojave's latitude. */
const U_OVER_LAUNCH = Math.asin(Math.sin(launchSite.lat * DEG) / Math.sin(INCLINATION));
/** The first launch day's northbound pass over Mojave. */
export const FIRST_PASS_MS = EPOCH_MS + (U_OVER_LAUNCH / TAU) * PERIOD_MS;
/**
 * Longitude of the northbound equator crossing at the epoch, chosen so the
 * first pass flies right over Mojave.
 */
const NODE_AT_EPOCH =
  launchSite.lon -
  Math.atan2(Math.cos(INCLINATION) * Math.sin(U_OVER_LAUNCH), Math.cos(U_OVER_LAUNCH)) / DEG +
  EARTH_TURN * (FIRST_PASS_MS - EPOCH_MS);

/**
 * The orbital plane holds still in space while Earth turns beneath it, so
 * seen from the ground its equator crossing drifts west by 15° an hour.
 * (Without this, sunrises would come every ~87 minutes, not ~92.)
 */
const nodeLongitude = (ms: number): number => NODE_AT_EPOCH - EARTH_TURN * (ms - EPOCH_MS);

/** The point on the ground under orbit position `u` (radians from the northbound equator crossing) at time `ms`. */
export function groundPoint(u: number, ms: number): LatLon {
  const lat = Math.asin(Math.sin(INCLINATION) * Math.sin(u)) / DEG;
  const lon = nodeLongitude(ms) + Math.atan2(Math.cos(INCLINATION) * Math.sin(u), Math.cos(u)) / DEG;
  return { lat, lon: wrapLongitude(lon) };
}

/** The station's orbit position at a time, radians in [0, 2π). */
export function phaseAt(ms: number): number {
  const turns = (ms - EPOCH_MS) / PERIOD_MS;
  return (turns - Math.floor(turns)) * TAU;
}

/** A point on the orbit as it lies over the ground at time `ms`. */
export const orbitPoint = (u: number, ms: number): Vec3 => toVector(groundPoint(u, ms), ORBIT_RADIUS);

export const stationPosition = (ms: number): Vec3 => orbitPoint(phaseAt(ms), ms);

/** How far the ground track has turned about the poles between two instants, radians (negative: west). */
export const trackDrift = (fromMs: number, toMs: number): number => -EARTH_TURN * (toMs - fromMs) * DEG;

/** Unit vector along the station's direction of flight. */
export function flightDirection(ms: number): Vec3 {
  const u = phaseAt(ms);
  const ahead = orbitPoint(u + 0.001, ms);
  const here = orbitPoint(u, ms);
  return normalize([ahead[0] - here[0], ahead[1] - here[1], ahead[2] - here[2]]);
}

/* ------------------------------------------------------------------ */
/* Sun and shadow                                                      */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000;

/** Where the sun is overhead: declination from the day of the year, longitude from UTC time. */
export function subsolarPoint(ms: number): LatLon {
  const year = new Date(ms).getUTCFullYear();
  const dayOfYear = (ms - Date.UTC(year, 0, 1)) / DAY_MS;
  const lat = -23.44 * Math.cos((TAU / 365.25) * (dayOfYear + 10));
  const utcHours = (((ms % DAY_MS) + DAY_MS) % DAY_MS) / 3_600_000;
  return { lat, lon: wrapLongitude(-15 * (utcHours - 12)) };
}

export const sunDirection = (ms: number): Vec3 => toVector(subsolarPoint(ms));

/** Earth's shadow as a cylinder of radius 1 behind the planet (the penumbra is a few seconds wide at this altitude). */
export function inSunlight(point: Vec3, sun: Vec3): boolean {
  const along = dot(point, sun);
  if (along >= 0) return true;
  return dot(point, point) - along * along > 1;
}

export const isStationLit = (ms: number): boolean => inSunlight(stationPosition(ms), sunDirection(ms));

const SEARCH_STEP_MS = 10_000;
/** At high sun angles an orbit can stay lit for hours; past a day, give up. */
const SEARCH_LIMIT_MS = DAY_MS;

/** The first moment after `from` the station passes from shadow into sunlight, or null within a day. */
export function findNextSunrise(from: number): number | null {
  let before = from;
  let litBefore = isStationLit(before);
  while (before - from < SEARCH_LIMIT_MS) {
    const after = before + SEARCH_STEP_MS;
    const litAfter = isStationLit(after);
    if (!litBefore && litAfter) {
      // Narrow to a quarter of a second.
      let low = before;
      let high = after;
      while (high - low > 250) {
        const mid = (low + high) / 2;
        if (isStationLit(mid)) high = mid;
        else low = mid;
      }
      return high;
    }
    before = after;
    litBefore = litAfter;
  }
  return null;
}

let cachedSunrise: { readonly from: number; readonly at: number | null } | null = null;

/**
 * `findNextSunrise`, searched once and reused every second until the
 * sunrise has passed (or the clock jumps backward).
 */
export function nextSunrise(now: number): number | null {
  const cached = cachedSunrise;
  const valid =
    cached !== null &&
    now >= cached.from &&
    (cached.at === null ? now - cached.from < 60_000 : now < cached.at);
  if (cached !== null && valid) return cached.at;
  const at = findNextSunrise(now);
  cachedSunrise = { from: now, at };
  return at;
}

/* ------------------------------------------------------------------ */
/* Telemetry                                                           */
/* ------------------------------------------------------------------ */

export type StationState = {
  readonly altitudeKm: number;
  /** Orbital speed from vis-viva for a near-circular orbit. */
  readonly speedKmS: number;
  readonly subpoint: LatLon;
  readonly lit: boolean;
};

export function stationState(ms: number): StationState {
  const u = phaseAt(ms);
  const altitudeKm = ALTITUDE_KM + ALTITUDE_SWING_KM * Math.sin(u + 0.6);
  return {
    altitudeKm,
    speedKmS: Math.sqrt(MU / (EARTH_RADIUS_KM + altitudeKm)),
    subpoint: groundPoint(u, ms),
    lit: isStationLit(ms),
  };
}

/** "35.05°N, 118.15°W" */
export function formatLatLon({ lat, lon }: LatLon): string {
  return `${formatFixed(Math.abs(lat), 2)}°${lat >= 0 ? "N" : "S"}, ${formatFixed(Math.abs(lon), 2)}°${lon >= 0 ? "E" : "W"}`;
}

const pad = (value: number): string => String(value).padStart(2, "0");

/** "41:07": minutes and seconds; past an hour, "1:02:45". */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/* ------------------------------------------------------------------ */
/* The route                                                           */
/* ------------------------------------------------------------------ */

export type Arc = {
  readonly from: Vec3;
  readonly to: Vec3;
  /** 0 climbs and levels off onto the orbit, 1 leaves the orbit and steepens into the ground. */
  readonly shape: 0 | 1;
};

/** Ascent: from the pad up to the station. */
export const ascentArc = (station: Vec3): Arc => ({ from: toVector(launchSite), to: station, shape: 0 });

/** Return: from the station down onto the lakebed. */
export const returnArc = (station: Vec3): Arc => ({ from: station, to: toVector(landingSite), shape: 1 });

/** Height added mid-arc: a little for a short hop, more for a long sweep, so arcs clear the planet. */
export const ARC_LIFT = { base: 0.015, perRadian: 0.06 } as const;

/**
 * A point along an arc. The GLSL in the scene's arc material is the same
 * formula; keep them in step.
 */
export function arcPoint({ from, to, shape }: Arc, t: number): Vec3 {
  const a = normalize(from);
  const b = normalize(to);
  const angle = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  const curve = shape === 0 ? Math.sin((t * Math.PI) / 2) : 1 - Math.cos((t * Math.PI) / 2);
  const lift = (ARC_LIFT.base + ARC_LIFT.perRadian * angle) * Math.sin(t * Math.PI);
  const radius = length(from) + (length(to) - length(from)) * curve + lift;
  return scale(slerp(a, b, t), radius);
}
