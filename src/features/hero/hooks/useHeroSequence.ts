"use client";

import { type RefObject, useCallback, useRef } from "react";
import { type ChapterMedia, useScrollChapter } from "@/hooks/useScrollChapter";

/** Pinned for this many viewport heights of scroll. */
const LENGTH = 3;

function part(root: HTMLElement, name: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-hero="${name}"]`);
}

/**
 * The scroll timeline, in beats (units are shares of the pinned distance,
 * the whole runs ~11):
 *   0    the copy drifts up and blurs out; the horizon light fades
 *   0.4  the planet rises and grows, the camera pushes in, the sun comes round
 *   5.3  with Earth filling the screen, the statement surfaces
 *   5.7  its words brighten one by one, 30% → 100%
 *   then the serif caption, and a short hold before the next chapter
 */
function buildHeroTimeline(
  timeline: gsap.core.Timeline,
  root: HTMLElement,
  progress: RefObject<number>,
  { wide }: ChapterMedia,
): void {
  const words = root.querySelectorAll<HTMLElement>('[data-hero="statement"] [data-word]');

  timeline
    .fromTo(
      part(root, "copy"),
      // Blur is costly on big type: wide screens only.
      { y: 0, opacity: 1, filter: wide ? "blur(0px)" : "none" },
      {
        y: () => -0.14 * window.innerHeight,
        opacity: 0,
        filter: wide ? "blur(16px)" : "none",
        duration: 2.4,
        ease: "power2.in",
      },
      0,
    )
    .to(part(root, "meta"), { y: -24, opacity: 0, duration: 1.4, ease: "power2.in" }, 0)
    .to(part(root, "light"), { opacity: 0, duration: 1.6, ease: "power1.in" }, 0.2)
    .to(progress, { current: 1, duration: 6.5, ease: "power2.inOut" }, 0.4)
    .fromTo(part(root, "view"), { opacity: 0 }, { opacity: 1, duration: 1 }, 5.3)
    .fromTo(words, { opacity: 0.3 }, { opacity: 1, duration: 0.6, stagger: 0.28 }, 5.7)
    .fromTo(
      part(root, "caption"),
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 1.2, ease: "power2.out" },
      ">-0.1",
    )
    .to({}, { duration: 1.2 });
}

/**
 * The hero as one pinned chapter, on every screen size (its content fits a
 * phone). `progress` drives the 3D scene. Reduced motion: no pin and no
 * timeline; the hero is a still frame followed by the statement.
 */
export function useHeroSequence<T extends HTMLElement>() {
  const progress = useRef(0);
  const build = useCallback(
    (timeline: gsap.core.Timeline, root: HTMLElement, media: ChapterMedia) =>
      buildHeroTimeline(timeline, root, progress, media),
    [],
  );
  const ref = useScrollChapter<T>({ length: LENGTH, scrub: 1, pinNarrow: true, fallback: "none", build });
  return { ref, progress };
}
