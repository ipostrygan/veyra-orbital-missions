import { Vector3 } from "three";
import { flightDirection, phaseAt, stationPosition, sunDirection } from "../utils/orbit";

/**
 * Where everything is this frame, from the wall clock: the station's
 * position and attitude, its orbit phase and the sun. Written once per
 * frame by `TrackClock`, read by every part of the scene.
 */
export type Track = {
  readonly position: Vector3;
  /** Direction of flight. */
  readonly forward: Vector3;
  /** Away from Earth (zenith). */
  readonly up: Vector3;
  /** forward × up: completes the station's frame. */
  readonly side: Vector3;
  readonly sun: Vector3;
  phase: number;
  time: number;
};

export function createTrack(): Track {
  return {
    position: new Vector3(),
    forward: new Vector3(1, 0, 0),
    up: new Vector3(0, 1, 0),
    side: new Vector3(0, 0, 1),
    sun: new Vector3(0, 0, 1),
    phase: 0,
    time: 0,
  };
}

export function updateTrack(track: Track, ms: number): void {
  track.time = ms;
  track.phase = phaseAt(ms);
  track.position.set(...stationPosition(ms));
  track.up.copy(track.position).normalize();
  track.forward.set(...flightDirection(ms));
  track.side.crossVectors(track.forward, track.up).normalize();
  track.sun.set(...sunDirection(ms));
}
