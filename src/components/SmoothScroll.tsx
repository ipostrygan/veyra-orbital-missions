"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { useIntroPhase } from "@/features/intro/hooks/useIntroPhase";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * Lenis smooth scroll driven by GSAP's ticker so ScrollTrigger and
 * Lenis share one frame loop. Disabled entirely for reduced motion.
 * Held still while the intro loader is on screen.
 */
export function SmoothScroll() {
  const reducedMotion = usePrefersReducedMotion();
  const introPhase = useIntroPhase();
  const lenis = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const instance = new Lenis({ lerp: 0.1, anchors: { offset: 0 } });
    instance.on("scroll", ScrollTrigger.update);
    const onTick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    lenis.current = instance;

    return () => {
      gsap.ticker.remove(onTick);
      instance.destroy();
      lenis.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (introPhase === "playing") lenis.current?.stop();
    else lenis.current?.start();
  }, [introPhase, reducedMotion]);

  return null;
}
