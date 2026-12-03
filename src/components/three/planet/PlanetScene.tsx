"use client"

import { type RefObject, useRef, useState } from "react"
import { Canvas } from "@react-three/fiber"
import { Vector3 } from "three"
import { ReadySignal } from "@/components/three/ReadySignal"
import { Earth } from "./Earth"
import { HeroCamera } from "./HeroCamera"
import { Orbit } from "./Orbit"
import { getSceneQuality } from "@/components/three/earth/quality"
import { Starfield } from "./Starfield"
import { usePointer } from "./usePointer"

/** --color-bg. */
const PAGE = "#050507"

export type PlanetSceneProps = {
  /** False for reduced motion: one still, composed frame. */
  readonly animate: boolean
  /** False while off screen: the frame loop stops. */
  readonly active: boolean
  /** 0 = below the frame, 1 = at rest on the horizon. */
  readonly rise: RefObject<number>
  /** Scroll through the pinned chapter, 0 to 1. */
  readonly progress: RefObject<number>
  readonly onReady: () => void
}

/**
 * Earth from orbit: starfield, the planet with its atmosphere, and the
 * station's orbit. Loaded lazily; never part of the critical path.
 */
export default function PlanetScene({ animate, active, rise, progress, onReady }: PlanetSceneProps) {
  const [quality] = useState(getSceneQuality)
  const sun = useRef(new Vector3(0, 0, -1))
  const pointer = usePointer(animate)
  const frameloop = !animate ? "demand" : active ? "always" : "never"

  return (
    <Canvas
      aria-hidden
      dpr={[quality.dpr[0], quality.dpr[1]]}
      frameloop={frameloop}
      camera={{ fov: 34, near: 0.01, far: 100, position: [0, 0, 2] }}
      // Opaque, cleared to the page colour: additive glow on a transparent
      // canvas also adds alpha, which shows as a dark seam over the page.
      gl={{ antialias: quality.antialias, alpha: false, powerPreference: "high-performance" }}
    >
      <color attach="background" args={[PAGE]} />
      <HeroCamera rise={rise} progress={progress} sun={sun} />
      <Starfield count={quality.stars} animate={animate} pointer={pointer} />
      <Earth
        tier={quality.tier}
        segments={quality.segments}
        animate={animate}
        rise={rise}
        progress={progress}
        sun={sun}
      />
      <Orbit animate={animate} rise={rise} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}
