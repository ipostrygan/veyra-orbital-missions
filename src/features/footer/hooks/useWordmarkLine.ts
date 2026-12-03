"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/**
 * The closing wordmark's line, scrubbed by scroll: every `[data-segment]`
 * grows from the centre (scaleX 0 → 1) as the wordmark rises into view,
 * full by the time it reaches the bottom of the page. The segments are
 * drawn full in CSS, so reduced motion and no-JS see the finished line.
 */
export function useWordmarkLine<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const segments = root.querySelectorAll<HTMLElement>("[data-segment]");
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          segments,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom bottom", scrub: 0.6 },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return ref;
}
