"use client"

import { useRef } from "react"
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap"

/**
 * Drifts the returned ref vertically while its parent scrolls through the
 * viewport, scrubbed: from +amount% of its height to -amount%. For giant
 * background words. Reduced motion: no-op.
 */
export function useParallax<T extends HTMLElement>(amount = 18) {
  const ref = useRef<T>(null)

  useGSAP(
    () => {
      const element = ref.current
      const trigger = element?.parentElement
      if (!element || !trigger) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          element,
          { yPercent: amount },
          {
            yPercent: -amount,
            ease: "none",
            scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: true },
          },
        )
      })
      return () => mm.revert()
    },
    { dependencies: [amount] },
  )

  return ref
}
