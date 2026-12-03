"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { INTRO } from "@/lib/intro/config";
import { getIntroAssetProgress, trackIntroAsset } from "@/lib/intro/assets";
import { getIntroPhase, launchIntro, writeAttribute } from "@/lib/intro/store";
import { altitudeAt, countdownAt } from "../utils/readout";

/** Share of the remaining gap the shown progress closes each 60fps frame. */
const CHASE = 0.09;
/** From the end of loading to the hand-off. */
const EXIT_MS = { full: 1300, reduced: 0 } as const;
/** Time the chase needs to run the line out to 100 once forced. */
const RUN_OUT_MS = 300;

function part(root: HTMLElement, name: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(`[data-intro-part="${name}"]`);
  if (!element) throw new Error(`Intro loader is missing [data-intro-part="${name}"]`);
  return element;
}

/**
 * Drives the intro loader.
 * Progress shown = min(real asset progress, elapsed / minMs), chased smoothly
 * and never moving backwards, so the line only grows as fast as loading
 * allows and never reaches 100 before minMs. Then the words slide in and are
 * swallowed, the line contracts into the launch point and the hero takes
 * over in the same frame. The fail-safe forces completion early enough that
 * the hand-off lands by maxMs, whatever is still loading.
 * Time counts from navigation start: the loader is painted from first paint.
 * Reduced motion: progress without easing, then a 300ms fade.
 * `finished` turns true once the loader is gone and can be unmounted.
 */
export function useIntroSequence<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [finished, setFinished] = useState(false);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root || getIntroPhase() !== "playing") return;

      writeAttribute("running");
      window.scrollTo(0, 0);
      trackIntroAsset("fonts", document.fonts.ready);

      const segments = root.querySelectorAll<HTMLElement>('[data-intro-part="segment"]');
      const words = [part(root, "word-start"), part(root, "word-end")] as const;
      const dot = part(root, "dot");
      const readout = part(root, "readout");
      const countdown = part(root, "countdown");
      const altitude = part(root, "altitude");

      const reduced = prefersReducedMotion();
      const accent = getComputedStyle(root).getPropertyValue("--color-accent").trim();
      const exitMs = reduced ? EXIT_MS.reduced : EXIT_MS.full;
      const hardStopMs = INTRO.maxMs - exitMs;
      const forceAtMs = hardStopMs - RUN_OUT_MS;
      let shown = 0;

      const render = (progress: number) => {
        gsap.set(segments, { scaleX: progress });
        const nextCountdown = countdownAt(progress);
        const nextAltitude = altitudeAt(progress);
        if (countdown.textContent !== nextCountdown) countdown.textContent = nextCountdown;
        if (altitude.textContent !== nextAltitude) altitude.textContent = nextAltitude;
      };

      const handOff = () => {
        launchIntro();
        setFinished(true);
      };

      const exit = () => {
        if (reduced) {
          // Keep the loader painted over the now-final page while it fades.
          gsap.set(root, { display: "block" });
          launchIntro();
          gsap.to(root, {
            opacity: 0,
            duration: 0.3,
            ease: "power1.out",
            onComplete: () => setFinished(true),
          });
          return;
        }

        gsap
          .timeline({ defaults: { ease: "expo.inOut" } })
          .to(readout, { opacity: 0, y: -6, duration: 0.5, ease: "power2.out" }, 0)
          .to(segments, { backgroundColor: accent, duration: 0.35, ease: "power2.out" }, 0)
          .to(words[0], { xPercent: 102, duration: 1.05 }, 0.1)
          .to(words[1], { xPercent: -102, duration: 1.05 }, 0.1)
          .to(segments, { scaleX: 0, duration: 1.1 }, 0.15)
          .fromTo(
            dot,
            { scale: 0, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.45, ease: "expo.out" },
            0.95,
          )
          .call(handOff, undefined, exitMs / 1000);
      };

      const tick = () => {
        const elapsed = performance.now();
        const pacing = Math.min(elapsed / INTRO.minMs, 1);
        const target = elapsed >= forceAtMs ? 1 : Math.min(getIntroAssetProgress(), pacing);

        if (reduced) {
          shown = Math.max(shown, target);
        } else {
          const step = 1 - Math.pow(1 - CHASE, gsap.ticker.deltaRatio(60));
          shown = Math.max(shown, shown + (target - shown) * step);
        }
        const complete = (target === 1 && 1 - shown < 0.004) || elapsed >= hardStopMs;
        if (complete) shown = 1;
        render(shown);

        if (complete) {
          gsap.ticker.remove(tick);
          exit();
        }
      };

      render(0);
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    },
    { scope: ref },
  );

  return { ref, finished };
}
