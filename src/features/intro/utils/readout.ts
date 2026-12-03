/** Seconds on the loader's countdown, T-00:00:03 → T-00:00:00. */
export const COUNTDOWN_SECONDS = 3;
/** Altitude at full progress: the Kármán line, where space begins. */
export const KARMAN_LINE_KM = 100;

/** Countdown digit for a progress of 0 to 1. */
export function countdownAt(progress: number): string {
  return String(Math.ceil(COUNTDOWN_SECONDS * (1 - progress)));
}

/** Zero-padded altitude in km for a progress of 0 to 1: "000" → "100". */
export function altitudeAt(progress: number): string {
  return String(Math.round(progress * KARMAN_LINE_KM)).padStart(3, "0");
}
