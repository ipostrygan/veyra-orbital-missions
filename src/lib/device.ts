/** Phones and small tablets: the 3D scenes drop to their lighter tier. */
const LITE = "(max-width: 47.99rem), (pointer: coarse) and (max-width: 63.99rem)"

/** Browser only: call it when a scene mounts, never during render on the server. */
export function isLiteDevice(): boolean {
  return window.matchMedia(LITE).matches
}

type DeviceHints = Navigator & {
  /** GB, rounded down; Chromium only. */
  readonly deviceMemory?: number
  readonly connection?: { readonly saveData?: boolean }
}

/**
 * Too weak (or asked to save data) for an optional WebGL scene: under 4 GB
 * of memory, fewer than 4 cores, or Save-Data on. Such devices get the
 * static version. Browser only.
 */
export function isLowEndDevice(): boolean {
  const hints = navigator as DeviceHints
  return (
    (hints.deviceMemory !== undefined && hints.deviceMemory < 4) ||
    hints.hardwareConcurrency < 4 ||
    hints.connection?.saveData === true
  )
}
