"use client"

import { type RefObject, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import type { PerspectiveCamera } from "three"
import { ReadySignal } from "@/components/three/ReadySignal"
import { isLiteDevice } from "@/lib/device"
import type { JourneyProgress } from "../utils/progress"
import { FOV, sphereDistance } from "./framing"
import { MorphSphere } from "./MorphSphere"
import { TextRings } from "./TextRings"

type Quality = {
  readonly sphereSegments: number
  readonly ringSegments: number
  /** Noise octaves in the sphere's shader: its main cost per pixel. */
  readonly octaves: number
  readonly dpr: [number, number]
}

const FULL: Quality = { sphereSegments: 128, ringSegments: 384, octaves: 5, dpr: [1, 1.75] }
const LITE: Quality = { sphereSegments: 64, ringSegments: 192, octaves: 3, dpr: [1, 1.5] }

/** Keeps the unit sphere at the size the DOM copy is laid out for. */
function FitCamera() {
  useFrame(({ camera, size }) => {
    const distance = sphereDistance(size.width, size.height)
    if (camera.position.z !== distance) {
      const perspective = camera as PerspectiveCamera
      perspective.position.set(0, 0, distance)
      perspective.updateProjectionMatrix()
    }
  })
  return null
}

export type JourneySceneProps = {
  /** False while off screen: the frame loop stops. */
  readonly active: boolean
  readonly progress: RefObject<JourneyProgress>
  readonly onReady: () => void
}

/**
 * The journey's centrepiece: a sphere whose surface changes with each
 * chapter, inside rings of turning text. Transparent, over the photographs.
 */
export default function JourneyScene({ active, progress, onReady }: JourneySceneProps) {
  const [quality] = useState(() => (isLiteDevice() ? LITE : FULL))

  return (
    <Canvas
      aria-hidden
      dpr={quality.dpr}
      frameloop={active ? "always" : "never"}
      camera={{ fov: FOV, near: 0.1, far: 50, position: [0, 0, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <FitCamera />
      <MorphSphere segments={quality.sphereSegments} octaves={quality.octaves} progress={progress} />
      <TextRings segments={quality.ringSegments} progress={progress} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  )
}
