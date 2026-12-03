"use client"

import { useSyncExternalStore } from "react"

/**
 * A shared one-second clock. Reads time only in the browser:
 * with cacheComponents, `new Date()` during prerender fails the build,
 * so the server snapshot is null and callers render a placeholder.
 */
let now: Date | null = null
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function tick(): void {
  now = new Date()
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  if (listeners.size === 1) {
    tick()
    timer = setInterval(tick, 1000)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) clearInterval(timer)
  }
}

const getSnapshot = (): Date | null => now
const getServerSnapshot = (): Date | null => null

export function useNow(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
