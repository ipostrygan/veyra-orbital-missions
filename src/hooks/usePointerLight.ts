"use client"

import { useEffect, useRef } from "react"

/**
 * Linear-style light: as a mouse or pen moves over the returned ref, every
 * `.pointer-light` inside it gets `--pointer-x` / `--pointer-y` relative to
 * itself, so one cursor lights the nearest borders of every card at once
 * (see `.pointer-light` in globals.css). Touch is ignored. One write per frame.
 */
export function usePointerLight<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    let frame = 0
    let x = 0
    let y = 0

    const paint = () => {
      frame = 0
      root.querySelectorAll<HTMLElement>(".pointer-light").forEach((element) => {
        const box = element.getBoundingClientRect()
        element.style.setProperty("--pointer-x", `${x - box.left}px`)
        element.style.setProperty("--pointer-y", `${y - box.top}px`)
      })
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      x = event.clientX
      y = event.clientY
      frame ||= requestAnimationFrame(paint)
    }

    root.addEventListener("pointermove", move, { passive: true })
    return () => {
      root.removeEventListener("pointermove", move)
      cancelAnimationFrame(frame)
    }
  }, [])

  return ref
}
