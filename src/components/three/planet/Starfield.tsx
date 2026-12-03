"use client"

import { type RefObject, useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { BufferAttribute, BufferGeometry, type Group, MathUtils, type Points, type ShaderMaterial } from "three"
import { createRandom } from "./random"
import { createPointsMaterial } from "@/components/three/earth/shaders"
import type { Pointer } from "./usePointer"

const RADIUS = 40
/** Radians per second around the vertical axis. */
const DRIFT = 0.004
/** Maximum tilt toward the pointer, in radians. */
const PARALLAX = { x: 0.025, y: 0.04 } as const

function createStarGeometry(count: number): BufferGeometry {
  const random = createRandom(31)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const alphas = new Float32Array(count)
  const phases = new Float32Array(count)

  for (let i = 0; i < count; i += 1) {
    // Uniform on the sphere.
    const z = random() * 2 - 1
    const angle = random() * Math.PI * 2
    const ring = Math.sqrt(1 - z * z)
    positions.set([Math.cos(angle) * ring * RADIUS, z * RADIUS, Math.sin(angle) * ring * RADIUS], i * 3)
    // Mostly faint pinpricks, a few brighter stars.
    const magnitude = Math.pow(random(), 3.2)
    sizes[i] = 1.1 + magnitude * 2.6
    alphas[i] = 0.18 + magnitude * 0.75
    phases[i] = random() * Math.PI * 2
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1))
  geometry.setAttribute("aAlpha", new BufferAttribute(alphas, 1))
  geometry.setAttribute("aPhase", new BufferAttribute(phases, 1))
  return geometry
}

type StarfieldProps = {
  readonly count: number
  readonly animate: boolean
  readonly pointer: RefObject<Pointer>
}

/** Sparse stars on a distant sphere: slow drift, a faint twinkle, pointer parallax. */
export function Starfield({ count, animate, pointer }: StarfieldProps) {
  const tilt = useRef<Group>(null)
  const stars = useRef<Points<BufferGeometry, ShaderMaterial>>(null)
  const geometry = useMemo(() => createStarGeometry(count), [count])
  const material = useMemo(() => createPointsMaterial(), [])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state, delta) => {
    const points = stars.current
    if (!points) return
    const uniforms = points.material.uniforms
    if (uniforms.uPixelRatio) uniforms.uPixelRatio.value = state.viewport.dpr
    if (!animate) return

    if (uniforms.uTime && uniforms.uTwinkle) {
      uniforms.uTime.value = state.clock.elapsedTime
      uniforms.uTwinkle.value = 0.35
    }
    points.rotation.y += Math.min(delta, 0.1) * DRIFT
    if (tilt.current) {
      const { x, y } = pointer.current
      tilt.current.rotation.x = MathUtils.damp(tilt.current.rotation.x, -y * PARALLAX.x, 2.5, delta)
      tilt.current.rotation.y = MathUtils.damp(tilt.current.rotation.y, -x * PARALLAX.y, 2.5, delta)
    }
  })

  return (
    <group ref={tilt}>
      <points ref={stars} geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}
