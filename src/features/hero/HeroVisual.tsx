"use client";

import dynamic from "next/dynamic";
import { type RefObject, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useInView } from "@/hooks/useInView";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/cn";
import { HorizonLight } from "./HorizonLight";
import { useHorizonHandoff } from "./hooks/useHorizonHandoff";

/** One loader, shared by next/dynamic and the intro's progress tracking. */
const loadPlanetScene = () => import("@/components/three/planet/PlanetScene");

const PlanetScene = dynamic(loadPlanetScene, { ssr: false, loading: () => null });

/**
 * Static atmosphere glow along the limb: shown during SSR and while three.js
 * and the textures load, and kept if WebGL is unavailable.
 */
function Glow({ hidden = false }: { readonly hidden?: boolean }) {
  return (
    <div
      className={cn(
        "absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(ellipse_80%_55%_at_50%_100%,rgb(127_168_255/0.16),transparent_70%)]",
        "transition-opacity duration-1000 ease-out-expo",
        hidden && "opacity-0",
      )}
    />
  );
}

/** If the scene fails (no WebGL), settle the hand-off anyway: the light still lands on the glow. */
function SceneUnavailable({ onSettle }: { readonly onSettle: () => void }) {
  useEffect(onSettle, [onSettle]);
  return null;
}

/**
 * The planet, behind the hero's copy. Exactly one viewport tall, so the
 * limb and the horizon light (LIMB_TOP) sit at the same height in both.
 * The canvas fades in over the glow once its first frame is drawn.
 */
export function HeroVisual({ progress }: { readonly progress: RefObject<number> }) {
  const reducedMotion = usePrefersReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const inView = useInView(frame);
  const [ready, setReady] = useState(false);
  const { ref, rise, onSceneReady } = useHorizonHandoff<HTMLDivElement>(loadPlanetScene);

  const handleReady = useCallback(() => {
    setReady(true);
    onSceneReady();
  }, [onSceneReady]);

  return (
    <div ref={frame} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-svh">
      <Glow hidden={ready} />
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-1000 ease-out-expo",
          !ready && "opacity-0",
        )}
      >
        <ErrorBoundary fallback={<SceneUnavailable onSettle={onSceneReady} />}>
          <Suspense fallback={null}>
            <PlanetScene
              animate={!reducedMotion}
              active={inView}
              rise={rise}
              progress={progress}
              onReady={handleReady}
            />
          </Suspense>
        </ErrorBoundary>
      </div>
      <HorizonLight ref={ref} />
    </div>
  );
}
