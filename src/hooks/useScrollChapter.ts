"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, MOTION_REDUCED, useGSAP } from "@/lib/gsap";

/** Below this width chapters only pin if they opt in with `pinNarrow`. */
const WIDE = "(min-width: 48rem)";

export type ChapterMedia = {
  /** At least 768px wide: room for heavier effects such as blur. */
  readonly wide: boolean;
};

type ScrollChapterOptions = {
  /** Scroll distance the chapter stays pinned for, in viewport heights. */
  readonly length?: number;
  /** Seconds the playhead takes to catch up with the scrollbar. */
  readonly scrub?: number;
  /**
   * Also pin below 768px. Only for chapters whose content fits one small
   * viewport; taller ones should scroll normally there.
   */
  readonly pinNarrow?: boolean;
  /**
   * When the chapter does not pin (reduced motion, or narrow without
   * `pinNarrow`): "end" jumps the timeline to its end state; "none" leaves
   * the authored layout untouched, for chapters designed to read statically.
   */
  readonly fallback?: "end" | "none";
  /** Builds the scrubbed timeline. Runs inside the chapter's GSAP context. */
  readonly build: (timeline: gsap.core.Timeline, root: HTMLElement, media: ChapterMedia) => void;
};

/** A full-bleed chapter pinned while its timeline scrubs with scroll. */
export function useScrollChapter<T extends HTMLElement>({
  length = 1.5,
  scrub = 0.6,
  pinNarrow = false,
  fallback = "end",
  build,
}: ScrollChapterOptions) {
  const ref = useRef<T>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      // One of motion/reduce always matches, so this runs on every screen.
      mm.add({ motion: MOTION_OK, reduce: MOTION_REDUCED, wide: WIDE }, (context) => {
        const { motion = false, wide = false } = context.conditions ?? {};
        const media: ChapterMedia = { wide };

        if (motion && (wide || pinNarrow)) {
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: () => `+=${window.innerHeight * length}`,
              pin: true,
              scrub,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });
          build(timeline, root, media);
          return;
        }

        if (fallback === "end") {
          const timeline = gsap.timeline({ paused: true });
          build(timeline, root, media);
          timeline.progress(1);
        }
      });
      return () => mm.revert();
    },
    // `build` is read when the timeline is made and is not a dependency:
    // a new function each render doesn't rebuild the chapter.
    { scope: ref, dependencies: [length, scrub, pinNarrow, fallback] },
  );

  return ref;
}
