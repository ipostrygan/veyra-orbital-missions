"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh, ShaderMaterial, SphereGeometry } from "three";
import type { JourneyProgress } from "../utils/progress";
import { createMorphSphereMaterial } from "./sphereMaterial";

/** Radians per second, and per chapter of scroll. */
const SPIN = { time: 0.05, scroll: 0.55 } as const;
/** Axis tipped toward the camera, so the turn reads as a globe's. */
const TILT: readonly [number, number, number] = [0.32, 0, -0.12];

type MorphSphereProps = {
  readonly segments: number;
  readonly octaves: number;
  readonly progress: RefObject<JourneyProgress>;
};

type ShaderMesh = Mesh<SphereGeometry, ShaderMaterial>;

export function MorphSphere({ segments, octaves, progress }: MorphSphereProps) {
  const sphere = useRef<ShaderMesh>(null);
  const elapsed = useRef(0);
  const material = useMemo(() => createMorphSphereMaterial(octaves), [octaves]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const mesh = sphere.current;
    if (!mesh) return;
    elapsed.current += Math.min(delta, 0.1);
    const { chapter, position } = progress.current;
    mesh.rotation.y = elapsed.current * SPIN.time + position * SPIN.scroll;
    const uniforms = mesh.material.uniforms;
    if (uniforms.uMorph && uniforms.uTime) {
      uniforms.uMorph.value = chapter;
      uniforms.uTime.value = elapsed.current;
    }
  });

  return (
    <group rotation={TILT}>
      <mesh ref={sphere} material={material}>
        <sphereGeometry args={[1, segments, segments / 2]} />
      </mesh>
    </group>
  );
}
