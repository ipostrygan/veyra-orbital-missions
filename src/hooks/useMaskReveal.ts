"use client";

import { useRef } from "react";
import { onIntroLaunch } from "@/lib/intro/store";
import { deferInContext, gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

type MaskRevealOptions = {
  /**
   * "mount" plays as the page is revealed: at the intro hand-off, or on
   * hydration when the intro is skipped. "scroll" waits for the viewport.
   */
  readonly trigger?: "mount" | "scroll";
  readonly delay?: number;
  readonly stagger?: number;
};

/**
 * Masked line reveal: every `.mask-line > *` inside the returned ref
 * slides up from beneath its clipping parent. Reduced motion: no-op.
 */
export function useMaskReveal<T extends HTMLElement>({
  trigger = "scroll",
  delay = 0,
  stagger = 0.09,
}: MaskRevealOptions = {}) {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const lines = root.querySelectorAll<HTMLElement>(".mask-line > *");
      if (lines.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, (context) => {
        // `y` is pinned to 0 as well: in dev, StrictMode runs this twice, and the
        // second run would otherwise read the first run's offset back in as
        // pixel `y`, which the reveal never undoes, leaving the line masked.
        const reveal = { yPercent: 0, y: 0, duration: 1.3, ease: "expo.out", delay, stagger } as const;
        gsap.set(lines, { yPercent: 115, y: 0 });
        if (trigger === "mount") {
          return onIntroLaunch(deferInContext(context, () => gsap.to(lines, reveal)));
        }
        gsap.to(lines, {
          ...reveal,
          scrollTrigger: { trigger: root, start: "top 85%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [trigger, delay, stagger] },
  );

  return ref;
}
