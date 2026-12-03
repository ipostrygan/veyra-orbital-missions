"use client"

import { type RefObject, use, useEffect, useMemo, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import type { Group, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three"
import type { QualityTier } from "@/components/three/earth/quality"
import { createAtmosphereMaterial, createEarthMaterial } from "@/components/three/earth/shaders"
import { loadEarthTextures } from "@/components/three/earth/textures"

/** Thin shell: 2% of the radius, about 130 km. */
const ATMOSPHERE_SCALE = 1.02
/** Axis tipped away from the camera so the limb crosses mid-northern latitudes. */
const TILT: readonly [number, number, number] = [-0.3, 0, 0.16]
/** Puts longitude 32°E (the eastern Mediterranean at night) under the limb. */
const LONGITUDE = -2.13
/** Radians per second: a slow, visible drift, not a real day. */
const SPIN = 0.012
/** Extra turn over the whole scroll. */
const SCROLL_TURN = 0.45
const CLOUD_DRIFT = 0.0009

type EarthProps = {
  readonly tier: QualityTier
  readonly segments: number
  readonly animate: boolean
  readonly rise: RefObject<number>
  readonly progress: RefObject<number>
  readonly sun: RefObject<Vector3>
}

type ShaderMesh = Mesh<SphereGeometry, ShaderMaterial>

export function Earth({ tier, segments, animate, rise, progress, sun }: EarthProps) {
  const textures = use(loadEarthTextures(tier))
  const gl = useThree((state) => state.gl)
  const spin = useRef<Group>(null)
  const surface = useRef<ShaderMesh>(null)
  const shell = useRef<ShaderMesh>(null)
  const elapsed = useRef(0)

  const surfaceMaterial = useMemo(() => createEarthMaterial(textures), [textures])
  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(ATMOSPHERE_SCALE), [])

  // Upload now, while the intro is still on screen, not on the first visible frame.
  useEffect(() => {
    gl.initTexture(textures.day)
    gl.initTexture(textures.night)
    gl.initTexture(textures.clouds)
  }, [gl, textures])

  useEffect(() => () => surfaceMaterial.dispose(), [surfaceMaterial])
  useEffect(() => () => atmosphereMaterial.dispose(), [atmosphereMaterial])

  useFrame((_, delta) => {
    if (animate) elapsed.current += Math.min(delta, 0.1)
    if (spin.current) {
      spin.current.rotation.y = LONGITUDE + elapsed.current * SPIN + progress.current * SCROLL_TURN
    }
    const ground = surface.current?.material.uniforms
    if (ground?.uSun && ground.uCloudShift) {
      (ground.uSun.value as Vector3).copy(sun.current)
      ground.uCloudShift.value = elapsed.current * CLOUD_DRIFT
    }
    const air = shell.current?.material.uniforms
    if (air?.uSun && air.uStrength) {
      (air.uSun.value as Vector3).copy(sun.current)
      // The air catches the light as the limb reaches it.
      air.uStrength.value = rise.current * rise.current
    }
  })

  return (
    <group rotation={TILT}>
      <group ref={spin}>
        <mesh ref={surface} material={surfaceMaterial}>
          <sphereGeometry args={[1, segments, segments / 2]} />
        </mesh>
      </group>
      <mesh ref={shell} material={atmosphereMaterial} scale={ATMOSPHERE_SCALE}>
        <sphereGeometry args={[1, segments, segments / 2]} />
      </mesh>
    </group>
  )
}
