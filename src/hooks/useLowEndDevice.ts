"use client"

import { useSyncExternalStore } from "react"
import { isLowEndDevice } from "@/lib/device"

const never = (): (() => void) => () => {}

/**
 * Whether to skip optional WebGL on this device. The server, and the first
 * client render, assume yes, so the static version is what gets
 * server-rendered and hydration never mismatches.
 */
export function useLowEndDevice(): boolean {
  return useSyncExternalStore(never, isLowEndDevice, () => true)
}
