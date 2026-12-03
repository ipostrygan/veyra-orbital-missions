"use client"

import { type RefObject, useEffect, useState } from "react"

/**
 * Becomes true the first time the element comes within `rootMargin` of the
 * viewport, and stays true. For mounting heavy content (a WebGL scene) just
 * before it is needed. Unlike `useInView`, it starts false.
 */
export function useNearView(ref: RefObject<Element | null>, rootMargin = "100% 0px"): boolean {
  const [near, setNear] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || near) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true)
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, rootMargin, near])

  return near
}
