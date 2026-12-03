import { INTRO, type IntroAttribute } from "./config";

/**
 * Intro phase, shared outside React so animations can react to the launch
 * synchronously, in the same frame the loader hands off.
 * - pending: server render and hydration
 * - playing: loader on screen
 * - done: loader gone (or never shown), the hero owns the screen
 */
export type IntroPhase = "pending" | "playing" | "done";

let phase: IntroPhase = "pending";
let played = false;
const phaseListeners = new Set<() => void>();
const launchListeners = new Set<() => void>();

function readAttribute(): IntroAttribute | null {
  return document.documentElement.getAttribute("data-intro") as IntroAttribute | null;
}

export function writeAttribute(value: IntroAttribute): void {
  document.documentElement.setAttribute("data-intro", value);
}

/** Reads the decision the inline script made. Idempotent, browser only. */
function ensureInit(): void {
  if (phase !== "pending" || typeof document === "undefined") return;
  const attribute = readAttribute();
  played = attribute === "play" || attribute === "running";
  phase = played ? "playing" : "done";
}

function setPhase(next: IntroPhase): void {
  phase = next;
  phaseListeners.forEach((listener) => listener());
}

export function getIntroPhase(): IntroPhase {
  ensureInit();
  return phase;
}

/** True when the loader played on this page load (not skipped). */
export function introPlayed(): boolean {
  ensureInit();
  return played;
}

export function subscribeIntroPhase(listener: () => void): () => void {
  phaseListeners.add(listener);
  return () => phaseListeners.delete(listener);
}

/**
 * Runs `callback` at the hand-off: synchronously at the moment the loader
 * collapses into the launch point, or right away if that already happened.
 */
export function onIntroLaunch(callback: () => void): () => void {
  if (getIntroPhase() === "done") {
    callback();
    return () => {};
  }
  launchListeners.add(callback);
  return () => launchListeners.delete(callback);
}

/** The loader's last frame: hero listeners take over, then the loader leaves. */
export function launchIntro(): void {
  if (getIntroPhase() !== "playing") return;
  try {
    sessionStorage.setItem(INTRO.storageKey, "1");
  } catch {
    // Storage unavailable (privacy mode): the intro simply plays again.
  }
  writeAttribute("done");
  setPhase("done");
  const listeners = [...launchListeners];
  launchListeners.clear();
  listeners.forEach((listener) => listener());
}
