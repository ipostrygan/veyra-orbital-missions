"use client"

import { type RefObject, useEffect, useRef } from "react"

/** Pointer position across the window, -1 to 1 on each axis (y up). */
export type Pointer = { x: number, y: number }

/**
 * Tracks the pointer on the window (the canvas ignores pointer events so
 * it never blocks the page). Fine pointers only: touch has no hover to follow.
 */
export function usePointer(enabled: boolean): RefObject<Pointer> {
  const pointer = useRef<Pointer>({ x: 0, y: 0 })

  useEffect(() => {
    if (!enabled || !window.matchMedia("(pointer: fine)").matches) return
    const state = pointer.current
    const onMove = (event: PointerEvent) => {
      state.x = (event.clientX / window.innerWidth) * 2 - 1
      state.y = 1 - (event.clientY / window.innerHeight) * 2
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onMove)
      state.x = 0
      state.y = 0
    }
  }, [enabled])

  return pointer
}
