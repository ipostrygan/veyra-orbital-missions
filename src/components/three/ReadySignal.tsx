"use client";

import { useEffect, useEffectEvent } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Calls `onReady` once the scene's shaders are compiled and a frame has
 * been drawn, so a canvas can fade in without a hitch. Anything that
 * suspends (textures, fonts) holds the whole canvas back, so this covers
 * those as well. Mount it last inside a <Canvas>. `onReady` is read as an
 * effect event, so callers may pass a fresh function on every render.
 */
export function ReadySignal({ onReady }: { readonly onReady: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const ready = useEffectEvent(onReady);

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const compile = async () => {
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        // A failed precompile still shows the canvas: shaders compile on the first draw instead.
      }
      if (!cancelled) frame = requestAnimationFrame(() => ready());
    };
    void compile();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [gl, scene, camera]);

  return null;
}
