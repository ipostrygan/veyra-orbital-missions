"use client"

import { useSyncExternalStore } from "react"

const never = (): (() => void) => () => {}

/**
 * False on the server and during hydration, true from the first client
 * render after it. For UI that depends on browser-only state (storage,
 * locale): render a placeholder until this is true, so the server HTML
 * and the hydrating render always match.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  )
}
