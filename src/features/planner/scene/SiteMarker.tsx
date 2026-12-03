"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Mesh, type MeshBasicMaterial, Quaternion, type RingGeometry, Vector3 } from "three";
import { ACCENT } from "@/components/three/earth/shaders";
import { type Site, toVector } from "../utils/orbit";

/** Seconds per pulse. */
const PULSE = 2.6;
const Z = new Vector3(0, 0, 1);

/**
 * An orange point on the ground with a ring that swells and fades from it,
 * laid flat on the surface. The planet hides it on the far side.
 */
export function SiteMarker({ site, delay = 0 }: { readonly site: Site; readonly delay?: number }) {
  const pulse = useRef<Mesh<RingGeometry, MeshBasicMaterial>>(null);
  const { position, orientation } = useMemo(() => {
    const normal = new Vector3(...toVector(site));
    return {
      position: normal.clone().multiplyScalar(1.0015),
      orientation: new Quaternion().setFromUnitVectors(Z, normal),
    };
  }, [site]);

  useFrame((state) => {
    if (!pulse.current) return;
    const t = ((state.clock.elapsedTime + delay) % PULSE) / PULSE;
    const grow = 1 - (1 - t) ** 3;
    pulse.current.scale.setScalar(1 + grow * 2.4);
    pulse.current.material.opacity = (1 - t) * 0.7;
  });

  return (
    <group position={position} quaternion={orientation}>
      <mesh>
        <circleGeometry args={[0.0052, 24]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} side={DoubleSide} />
      </mesh>
      <mesh ref={pulse}>
        <ringGeometry args={[0.0075, 0.009, 48]} />
        <meshBasicMaterial color={ACCENT} toneMapped={false} transparent depthWrite={false} side={DoubleSide} />
      </mesh>
    </group>
  );
}
