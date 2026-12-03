"use client"

import { type RefObject, useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { BufferAttribute, BufferGeometry, type Group, type Points, type ShaderMaterial } from "three"
import { createPointsMaterial, createStationMaterial } from "@/components/three/earth/shaders"

/** 408 km above a 6,371 km Earth, to scale. */
const RADIUS = 1 + 408 / 6371
const DOTS = 240
/**
 * Orbital plane tipped toward the camera so the near half arcs over the
 * visible limb, then rolled for a diagonal crossing.
 */
const TILT: readonly [number, number, number] = [-0.86, 0.22, 0.12]
/** Radians per second: a crossing of the visible arc takes ~20 s. */
const SPEED = 0.07
/**
 * Where the station is in the first frame. The arc's apex over the limb is
 * at 3π/2; just before it, so the station drifts across the centre.
 */
const START = 4.2

function createRingGeometry(): BufferGeometry {
  const positions = new Float32Array(DOTS * 3)
  const sizes = new Float32Array(DOTS).fill(2.2)
  const alphas = new Float32Array(DOTS).fill(0.4)
  const angles = new Float32Array(DOTS)
  for (let i = 0; i < DOTS; i += 1) {
    const angle = (i / DOTS) * Math.PI * 2
    // Same parametrisation as a rotation about y, so a dot's angle matches the station's.
    positions.set([Math.cos(angle) * RADIUS, 0, -Math.sin(angle) * RADIUS], i * 3)
    angles[i] = angle
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1))
  geometry.setAttribute("aAlpha", new BufferAttribute(alphas, 1))
  geometry.setAttribute("aPhase", new BufferAttribute(angles, 1))
  return geometry
}

function createStationGeometry(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([RADIUS, 0, 0]), 3))
  return geometry
}

type OrbitProps = {
  readonly animate: boolean
  readonly rise: RefObject<number>
}

/**
 * The station's orbit as a dotted ring, with the station gliding along it
 * and a short bright wake in the dots behind it. The planet hides the far
 * side through the depth buffer.
 */
export function Orbit({ animate, rise }: OrbitProps) {
  const carrier = useRef<Group>(null)
  const ring = useRef<Points<BufferGeometry, ShaderMaterial>>(null)
  const station = useRef<Points<BufferGeometry, ShaderMaterial>>(null)
  const elapsed = useRef(0)

  const ringGeometry = useMemo(() => createRingGeometry(), [])
  const stationGeometry = useMemo(() => createStationGeometry(), [])
  const ringMaterial = useMemo(() => createPointsMaterial(), [])
  const stationMaterial = useMemo(() => createStationMaterial(), [])

  useEffect(
    () => () => {
      ringGeometry.dispose()
      stationGeometry.dispose()
      ringMaterial.dispose()
      stationMaterial.dispose()
    },
    [ringGeometry, stationGeometry, ringMaterial, stationMaterial],
  )

  useFrame((state, delta) => {
    if (animate) elapsed.current += Math.min(delta, 0.1)
    const angle = START + elapsed.current * SPEED
    if (carrier.current) carrier.current.rotation.y = angle

    const visible = rise.current * rise.current
    const dots = ring.current?.material.uniforms
    if (dots?.uPixelRatio && dots.uStation && dots.uTrail && dots.uOpacity) {
      dots.uPixelRatio.value = state.viewport.dpr
      dots.uStation.value = angle % (Math.PI * 2)
      dots.uTrail.value = 1
      dots.uOpacity.value = visible
    }
    const marker = station.current?.material.uniforms
    if (marker?.uPixelRatio && marker.uOpacity) {
      marker.uPixelRatio.value = state.viewport.dpr
      marker.uOpacity.value = visible
    }
  })

  return (
    <group rotation={TILT}>
      <points ref={ring} geometry={ringGeometry} material={ringMaterial} frustumCulled={false} />
      <group ref={carrier}>
        <points ref={station} geometry={stationGeometry} material={stationMaterial} frustumCulled={false} />
      </group>
    </group>
  )
}
