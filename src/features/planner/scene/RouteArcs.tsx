"use client";

import { type RefObject, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, type Points, type ShaderMaterial, Vector3 } from "three";
import { landingSite, launchSite, toVector } from "../utils/orbit";
import { createArcMaterial } from "./materials";
import type { Track } from "./track";

const DOTS = 200;
/** Seconds to draw an arc in. */
const DRAW = 2.2;
const LAUNCH = new Vector3(...toVector(launchSite));
const LANDING = new Vector3(...toVector(landingSite));

/** Dots that know only their place along the arc; the shader puts them in space. */
function createArcGeometry(): BufferGeometry {
  const along = new Float32Array(DOTS);
  for (let i = 0; i < DOTS; i += 1) along[i] = i / (DOTS - 1);
  const geometry = new BufferGeometry();
  // Unused by the shader, but it sets the draw count.
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(DOTS * 3), 3));
  geometry.setAttribute("aT", new BufferAttribute(along, 1));
  return geometry;
}

type ArcPoints = Points<BufferGeometry, ShaderMaterial>;

/**
 * The mission as two dotted arcs that follow the station: up from the pad
 * at Mojave to wherever the station is now, and down from it to the
 * lakebed at White Sands. The return draws in after the ascent.
 */
export function RouteArcs({ track }: { readonly track: RefObject<Track> }) {
  const ascent = useRef<ArcPoints>(null);
  const descent = useRef<ArcPoints>(null);
  const elapsed = useRef(0);

  const geometry = useMemo(() => createArcGeometry(), []);
  const ascentMaterial = useMemo(() => createArcMaterial(0), []);
  const descentMaterial = useMemo(() => createArcMaterial(1), []);

  useEffect(
    () => () => {
      geometry.dispose();
      ascentMaterial.dispose();
      descentMaterial.dispose();
    },
    [geometry, ascentMaterial, descentMaterial],
  );

  useFrame((state, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    const station = track.current.position;
    const arcs: readonly [ArcPoints | null, Vector3, Vector3, number][] = [
      [ascent.current, LAUNCH, station, 0],
      [descent.current, station, LANDING, DRAW * 0.6],
    ];
    for (const [arc, from, to, delay] of arcs) {
      const uniforms = arc?.material.uniforms;
      if (!uniforms?.uFrom || !uniforms.uTo || !uniforms.uDraw || !uniforms.uTime || !uniforms.uPixelRatio) continue;
      (uniforms.uFrom.value as Vector3).copy(from);
      (uniforms.uTo.value as Vector3).copy(to);
      const drawn = Math.min(1, Math.max(0, (elapsed.current - delay) / DRAW));
      uniforms.uDraw.value = 1 - (1 - drawn) ** 4;
      uniforms.uTime.value = elapsed.current;
      uniforms.uPixelRatio.value = state.viewport.dpr;
    }
  });

  return (
    <>
      <points ref={ascent} geometry={geometry} material={ascentMaterial} frustumCulled={false} />
      <points ref={descent} geometry={geometry} material={descentMaterial} frustumCulled={false} />
    </>
  );
}
