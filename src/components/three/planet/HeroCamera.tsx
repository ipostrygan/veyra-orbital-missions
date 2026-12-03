"use client"

import type { RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import type { PerspectiveCamera, Vector3 } from "three"
import { fieldOfView, frameHero, sunDirection } from "./framing"

type HeroCameraProps = {
  readonly rise: RefObject<number>
  readonly progress: RefObject<number>
  /** Written every frame for the planet's materials to read. */
  readonly sun: RefObject<Vector3>
}

/**
 * Frames the shot every frame from the hand-off (`rise`) and the scroll
 * (`progress`), and moves the sun. Mounted first, so it runs before the
 * objects that read the sun.
 */
export function HeroCamera({ rise, progress, sun }: HeroCameraProps) {
  useFrame(({ camera, size }) => {
    const lens = camera as PerspectiveCamera
    const aspect = size.width / Math.max(size.height, 1)
    const fov = fieldOfView(aspect)
    if (lens.fov !== fov) {
      lens.fov = fov
      lens.updateProjectionMatrix()
    }

    const framing = frameHero(aspect, fov, rise.current, progress.current)
    lens.position.set(0, 0, framing.distance)
    lens.rotation.set(framing.pitch, 0, 0)
    sunDirection(sun.current, framing.restAngularRadius, progress.current)
  })

  return null
}
