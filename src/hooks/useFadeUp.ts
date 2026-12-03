"use client"

import { useRef } from "react"
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap"

/**
 * Every `[data-reveal]` inside the returned ref rises into place in turn
 * as it scrolls into view (expo.out). Reduced motion: no-op.
 */
export function useFadeUp<T extends HTMLElement>({ stagger = 0.12 }: { readonly stagger?: number } = {}) {
  const ref = useRef<T>(null)

  useGSAP(
    () => {
      const root = ref.current
      if (!root) return
      const items = root.querySelectorAll<HTMLElement>("[data-reveal]")
      if (items.length === 0) return
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from(items, {
          autoAlpha: 0,
          y: 40,
          duration: 1.3,
          ease: "expo.out",
          stagger,
          scrollTrigger: { trigger: root, start: "top 72%", once: true },
        })
      })
      return () => mm.revert()
    },
    { scope: ref, dependencies: [stagger] },
  )

  return ref
}
