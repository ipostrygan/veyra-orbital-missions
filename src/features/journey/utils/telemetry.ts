import { formatFixed } from "@/lib/format";
import { BEAT } from "../chapters";

export type Telemetry = {
  /** Kilometres above sea level. */
  readonly altitude: number;
  /** Kilometres per second. */
  readonly velocity: number;
  /** Mission day, 1 to 7. */
  readonly day: number;
};

type Keyframe = Telemetry & { readonly at: number };

const { HOLD } = BEAT;

/**
 * The mission profile, keyed to the journey timeline (units are chapters).
 * Each chapter's rest carries its own story: the climb to engine cut-off,
 * orbit insertion, the days aboard, and the fall from entry interface.
 */
const PROFILE: readonly Keyframe[] = [
  { at: 0, altitude: 0, velocity: 0, day: 1 },
  { at: HOLD, altitude: 210, velocity: 7.61, day: 1 },
  { at: 1, altitude: 408, velocity: 7.66, day: 1 },
  { at: 1 + HOLD, altitude: 408, velocity: 7.66, day: 1.9 },
  { at: 2, altitude: 408, velocity: 7.66, day: 2 },
  { at: 2 + HOLD, altitude: 408, velocity: 7.66, day: 6.9 },
  { at: 3, altitude: 120, velocity: 7.82, day: 7 },
  { at: 3 + HOLD, altitude: 0, velocity: 0.007, day: 7 },
];

const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;

/** Telemetry at a point on the journey timeline, interpolated between keyframes. */
export function telemetryAt(position: number): Telemetry {
  const first = PROFILE[0]!;
  const last = PROFILE[PROFILE.length - 1]!;
  if (position <= first.at) return first;
  if (position >= last.at) return last;

  const next = PROFILE.findIndex((frame) => frame.at > position);
  const to = PROFILE[next]!;
  const from = PROFILE[next - 1]!;
  const t = (position - from.at) / (to.at - from.at);
  return {
    altitude: lerp(from.altitude, to.altitude, t),
    velocity: lerp(from.velocity, to.velocity, t),
    day: lerp(from.day, to.day, t),
  };
}

export type TelemetryReadout = { readonly altitude: string; readonly velocity: string; readonly day: string };

/** Fixed-width strings for the mono readout: "408.0 km", "7.66 km/s", "Day 04". */
export function formatTelemetry({ altitude, velocity, day }: Telemetry): TelemetryReadout {
  return {
    altitude: `${formatFixed(altitude, 1)} km`,
    velocity: `${formatFixed(velocity, 2)} km/s`,
    day: `Day ${String(Math.min(7, Math.floor(day))).padStart(2, "0")}`,
  };
}
