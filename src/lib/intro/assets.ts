/**
 * Real loading progress for the intro: each critical asset registers here
 * and is marked done when it settles. Failures count as settled, because
 * the loader should never wait on something that will not arrive.
 */
const assets = new Map<string, boolean>();

/** Registers a pending asset. Idempotent by name (Strict Mode safe). */
export function registerIntroAsset(name: string): void {
  if (!assets.has(name)) assets.set(name, false);
}

export function settleIntroAsset(name: string): void {
  assets.set(name, true);
}

/** Registers `task` and settles it when the promise does. */
export function trackIntroAsset(name: string, task: Promise<unknown>): void {
  registerIntroAsset(name);
  void settleWhenDone(name, task);
}

async function settleWhenDone(name: string, task: Promise<unknown>): Promise<void> {
  try {
    await task;
  } catch {
    // A failure counts as settled: the loader never waits on what will not arrive.
  }
  settleIntroAsset(name);
}

/** Share of registered assets that have settled, 0 to 1. */
export function getIntroAssetProgress(): number {
  if (assets.size === 0) return 1;
  let settled = 0;
  assets.forEach((done) => {
    if (done) settled += 1;
  });
  return settled / assets.size;
}
