"use client"

import { useSyncExternalStore } from "react"
import { MOTION_REDUCED, prefersReducedMotion } from "@/lib/motion"

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(MOTION_REDUCED)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

const getSnapshot = prefersReducedMotion
/** On the server assume reduced motion: render the final, static state. */
const getServerSnapshot = (): boolean => true

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
