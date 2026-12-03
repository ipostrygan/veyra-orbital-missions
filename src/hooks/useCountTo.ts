"use client"

import { type RefObject, useEffect, useRef } from "react"
import { gsap } from "@/lib/gsap"
import { prefersReducedMotion } from "@/lib/motion"

/**
 * Rolls the element's text to each new value (expo.out, 1s) instead of
 * jumping. It writes straight to the DOM, so the roll never re-renders
 * React: render the first value yourself and leave the text to this hook
 * after that (see `CountTo`). Reduced motion jumps. `format` must be
 * stable (module scope).
 */
export function useCountTo(
  ref: RefObject<HTMLElement | null>,
  value: number,
  format: (value: number) => string,
): void {
  const shown = useRef(value)

  useEffect(() => {
    const element = ref.current
    if (!element || shown.current === value) return
    if (prefersReducedMotion()) {
      shown.current = value
      element.textContent = format(value)
      return
    }
    const state = { value: shown.current }
    const tween = gsap.to(state, {
      value,
      duration: 1,
      ease: "expo.out",
      onUpdate: () => {
        shown.current = state.value
        element.textContent = format(state.value)
      },
      onComplete: () => {
        shown.current = value
        element.textContent = format(value)
      },
    })
    return () => {
      tween.kill()
    }
  }, [ref, value, format])
}
