"use client"

import { type RefObject, use, useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import type { Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three"
import type { QualityTier } from "@/components/three/earth/quality"
import { createAtmosphereMaterial, createEarthMaterial } from "@/components/three/earth/shaders"
import { loadEarthTextures } from "@/components/three/earth/textures"
import type { Track } from "./track"

const ATMOSPHERE_SCALE = 1.02
const CLOUD_DRIFT = 0.0009

type ShaderMesh = Mesh<SphereGeometry, ShaderMaterial>

type GlobeProps = {
  readonly tier: QualityTier
  readonly segments: number
  readonly track: RefObject<Track>
}

/**
 * The hero's Earth (same shader, same cached textures), unrotated: north
 * up, longitudes where the orbit math puts them. Lit by the real sun for
 * this moment, so the night side is where it is night now.
 */
export function Globe({ tier, segments, track }: GlobeProps) {
  const textures = use(loadEarthTextures(tier))
  const surface = useRef<ShaderMesh>(null)
  const shell = useRef<ShaderMesh>(null)
  const elapsed = useRef(0)

  const surfaceMaterial = useMemo(() => createEarthMaterial(textures), [textures])
  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(ATMOSPHERE_SCALE), [])

  useEffect(() => () => surfaceMaterial.dispose(), [surfaceMaterial])
  useEffect(() => () => atmosphereMaterial.dispose(), [atmosphereMaterial])

  useFrame((_, delta) => {
    elapsed.current += Math.min(delta, 0.1)
    const ground = surface.current?.material.uniforms
    if (ground?.uSun && ground.uCloudShift) {
      (ground.uSun.value as Vector3).copy(track.current.sun)
      ground.uCloudShift.value = elapsed.current * CLOUD_DRIFT
    }
    const air = shell.current?.material.uniforms
    if (air?.uSun) (air.uSun.value as Vector3).copy(track.current.sun)
  })

  return (
    <group>
      <mesh ref={surface} material={surfaceMaterial}>
        <sphereGeometry args={[1, segments, segments / 2]} />
      </mesh>
      <mesh ref={shell} material={atmosphereMaterial} scale={ATMOSPHERE_SCALE}>
        <sphereGeometry args={[1, segments, segments / 2]} />
      </mesh>
    </group>
  )
}
