"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useInView } from "@/hooks/useInView";
import { useLowEndDevice } from "@/hooks/useLowEndDevice";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/lib/cn";
import { gsap } from "@/lib/gsap";
import { LIMB_TOP } from "@/components/three/planet/config";

// The hero's own scene: the same Earth, atmosphere, stars and orbit with its orange station.
const PlanetScene = dynamic(() => import("@/components/three/planet/PlanetScene"), { ssr: false, loading: () => null });

/** Seconds for the planet to climb back to the horizon. */
const RISE = 2.8;

/**
 * The planet from the hero, rising again under "Your seat is held.", with
 * the station's orange dot coming round on its orbit. It sits at the foot
 * of the page, full-bleed, so it never runs under the text on a phone,
 * and it rises when its horizon comes into view (at once on a desktop,
 * after a short scroll on a phone). Loaded only now, off the critical
 * path. Reduced motion gets the still frame at rest; low-end devices and
 * browsers without WebGL keep the CSS glow.
 *
 * Place it in a positioned, isolated ancestor that spans the page.
 */
export function SuccessPlanet() {
  const reducedMotion = usePrefersReducedMotion();
  const lowEnd = useLowEndDevice();
  const frame = useRef<HTMLDivElement>(null);
  const horizon = useRef<HTMLDivElement>(null);
  const inView = useInView(frame);
  const rise = useRef(reducedMotion ? 1 : 0);
  const progress = useRef(0);
  const [ready, setReady] = useState(false);

  const handleReady = () => setReady(true);

  useEffect(() => {
    const target = horizon.current;
    if (!ready || !target) return;
    if (reducedMotion) {
      rise.current = 1;
      return;
    }
    let tween: gsap.core.Tween | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || tween) return;
        tween = gsap.to(rise, { current: 1, duration: RISE, ease: "expo.out", delay: 0.2 });
        observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      tween?.kill();
    };
  }, [ready, reducedMotion]);

  return (
    <div
      ref={frame}
      aria-hidden
      className="pointer-events-none absolute bottom-0 left-1/2 -z-10 h-svh w-screen -translate-x-1/2"
    >
      {/* What the planet shows at rest: the strip below the horizon. */}
      <div ref={horizon} className="absolute inset-x-0 bottom-0" style={{ height: `${(1 - LIMB_TOP) * 100}%` }} />
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(ellipse_80%_55%_at_50%_100%,rgb(127_168_255/0.16),transparent_70%)]",
          "transition-opacity duration-1000 ease-out-expo",
          ready && "opacity-0",
        )}
      />
      {lowEnd ? null : (
        <div className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-expo", !ready && "opacity-0")}>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <PlanetScene animate={!reducedMotion} active={inView} rise={rise} progress={progress} onReady={handleReady} />
            </Suspense>
          </ErrorBoundary>
        </div>
      )}
    </div>
  );
}
