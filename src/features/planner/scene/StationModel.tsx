"use client"

import { type RefObject, useEffect, useMemo, useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { type BufferGeometry, type Group, Matrix4, type Mesh, MeshStandardMaterial } from "three"
import { ACCENT } from "@/components/three/earth/shaders"
import type { SuiteId } from "@/domain/mission"
import { type SuiteModule, suiteModules } from "./station"
import type { Track } from "./track"

/** Seconds for a module's glow to settle on a new choice. */
const GLOW_EASE = 0.35

type StationModelProps = {
  readonly suite: SuiteId
  readonly track: RefObject<Track>
}

type ModuleMesh = Mesh<BufferGeometry, MeshStandardMaterial>

const hull = () => new MeshStandardMaterial({ color: "#b4b4ba", metalness: 0.55, roughness: 0.42 })

/**
 * The station, drawn far larger than life so it reads at globe scale: a
 * pressurised core with a truss across it and four solar wings, and the
 * three suites as distinct shapes: the dome on the Earth side, the window
 * ring around the core, the top deck facing space. The chosen suite glows
 * re-entry orange. Its frame follows the orbit: x along the flight, y away
 * from Earth.
 */
export function StationModel({ suite, track }: StationModelProps) {
  const frame = useRef<Group>(null)
  const modules = useRef<Partial<Record<SuiteId, ModuleMesh | null>>>({})
  const basis = useMemo(() => new Matrix4(), [])

  const materials = useMemo(
    () => ({
      core: hull(),
      wing: new MeshStandardMaterial({ color: "#3a3f4d", metalness: 0.45, roughness: 0.35 }),
      suites: {
        dome: hull(),
        window: hull(),
        deck: hull(),
      } satisfies Record<SuiteId, MeshStandardMaterial>,
    }),
    [],
  )

  useEffect(
    () => () => {
      materials.core.dispose()
      materials.wing.dispose()
      Object.values(materials.suites).forEach((material) => material.dispose())
    },
    [materials],
  )

  useFrame((state, delta) => {
    const { position, forward, up, side } = track.current
    if (frame.current) {
      frame.current.position.copy(position)
      frame.current.quaternion.setFromRotationMatrix(basis.makeBasis(forward, up, side))
    }
    const breathe = 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 1.6)
    const blend = 1 - Math.exp(-Math.min(delta, 0.1) / GLOW_EASE)
    for (const id of Object.keys(suiteModules) as SuiteId[]) {
      const material = modules.current[id]?.material
      if (!material) continue
      material.emissive.copy(ACCENT)
      const target = id === suite ? 1.6 * breathe : 0
      material.emissiveIntensity += (target - material.emissiveIntensity) * blend
    }
  })

  const setModule = (id: SuiteId) => (mesh: ModuleMesh | null) => {
    modules.current[id] = mesh
  }

  return (
    <group ref={frame}>
      {/* Pressurised core along the direction of flight. */}
      <mesh material={materials.core} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0032, 0.0032, 0.03, 20]} />
      </mesh>
      {/* Truss across the flight path, with two wings at each end. */}
      <mesh material={materials.core}>
        <boxGeometry args={[0.0016, 0.0016, 0.064]} />
      </mesh>
      {[-1, 1].flatMap((end) =>
        [-1, 1].map((wing) => (
          <mesh key={`${end}${wing}`} material={materials.wing} position={[wing * 0.0075, 0, end * 0.026]}>
            <boxGeometry args={[0.012, 0.0003, 0.017]} />
          </mesh>
        )),
      )}
      {(Object.entries(suiteModules) as [SuiteId, SuiteModule][]).map(([id, part]) => (
        <mesh
          key={id}
          ref={setModule(id)}
          material={materials.suites[id]}
          position={part.position}
          rotation={part.rotation}
        >
          <ModuleGeometry shape={part.shape} />
        </mesh>
      ))}
    </group>
  )
}

function ModuleGeometry({ shape }: { readonly shape: SuiteModule["shape"] }) {
  switch (shape) {
    case "dome":
      // The lower half of a sphere.
      return <sphereGeometry args={[0.0046, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
    case "ring":
      return <torusGeometry args={[0.0064, 0.0017, 14, 48]} />
    case "deck":
      return <cylinderGeometry args={[0.0058, 0.0058, 0.0016, 32]} />
  }
}
