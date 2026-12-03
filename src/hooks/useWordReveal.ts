"use client"

import { useRef } from "react"
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap"

/**
 * Word-by-word colour reveal scrubbed by scroll: each `[data-word]`
 * goes from muted (38%) to full. Reduced motion keeps words at full.
 */
export function useWordReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const words = root.querySelectorAll<HTMLElement>("[data-word]")

      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          words,
          { opacity: 0.38 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: root, start: "top 80%", end: "bottom 45%", scrub: true },
          },
        )
      })
      return () => mm.revert()
    },
    { scope: ref },
  )

  return ref
}
