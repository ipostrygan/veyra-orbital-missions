"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, type Group, type Points, type ShaderMaterial } from "three";
import { createPointsMaterial, createStationMaterial } from "@/components/three/earth/shaders";
import { FIRST_PASS_MS, orbitPoint, trackDrift } from "../utils/orbit";
import type { Track } from "./track";

const DOTS = 320;
/** CSS px: a little smaller than the hero's station, which is seen alone. */
const BEACON_SIZE = 18;

/**
 * The orbit's dots as it lay over the ground on the first launch; each
 * frame turns them to where it lies now. Each dot's phase is its place
 * on the orbit.
 */
function createRingGeometry(): BufferGeometry {
  const positions = new Float32Array(DOTS * 3);
  const phases = new Float32Array(DOTS);
  for (let i = 0; i < DOTS; i += 1) {
    const u = (i / DOTS) * Math.PI * 2;
    positions.set(orbitPoint(u, FIRST_PASS_MS), i * 3);
    phases[i] = u;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new BufferAttribute(new Float32Array(DOTS).fill(2), 1));
  geometry.setAttribute("aAlpha", new BufferAttribute(new Float32Array(DOTS).fill(0.32), 1));
  geometry.setAttribute("aPhase", new BufferAttribute(phases, 1));
  return geometry;
}

const BEACON = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(3), 3));

/**
 * The dotted orbit with a bright wake behind the station, and the station's
 * beacon, so it can be found from the far view. The ring is built once and
 * turned about the poles as Earth turns under the orbit (15° an hour).
 */
export function OrbitRing({ track }: { readonly track: RefObject<Track> }) {
  const plane = useRef<Group>(null);
  const ring = useRef<Points<BufferGeometry, ShaderMaterial>>(null);
  const beacon = useRef<Points<BufferGeometry, ShaderMaterial>>(null);
  const ringGeometry = useMemo(() => createRingGeometry(), []);
  const ringMaterial = useMemo(() => createPointsMaterial(), []);
  const beaconMaterial = useMemo(() => createStationMaterial(), []);

  useEffect(
    () => () => {
      ringGeometry.dispose();
      ringMaterial.dispose();
      beaconMaterial.dispose();
    },
    [ringGeometry, ringMaterial, beaconMaterial],
  );

  useFrame((state) => {
    const { phase, time, position } = track.current;
    if (plane.current) plane.current.rotation.y = trackDrift(FIRST_PASS_MS, time);
    const dots = ring.current?.material.uniforms;
    if (dots?.uPixelRatio && dots.uStation && dots.uTrail) {
      dots.uPixelRatio.value = state.viewport.dpr;
      dots.uStation.value = phase;
      dots.uTrail.value = 1;
    }
    if (beacon.current) {
      beacon.current.position.copy(position);
      const glow = beacon.current.material.uniforms;
      if (glow.uPixelRatio && glow.uSize) {
        glow.uPixelRatio.value = state.viewport.dpr;
        glow.uSize.value = BEACON_SIZE;
      }
    }
  });

  return (
    <>
      <group ref={plane}>
        <points ref={ring} geometry={ringGeometry} material={ringMaterial} frustumCulled={false} />
      </group>
      <points ref={beacon} geometry={BEACON} material={beaconMaterial} frustumCulled={false} />
    </>
  );
}
