"use client";

import { useScrollChapter } from "@/hooks/useScrollChapter";

/** Timeline beats: the night pass takes over at TURN, and the timeline rests until END. */
const TURN = 1.15;
const END = 2.7;
/** Pinned for this many viewport heights. */
const LENGTH = 2.2;

type PassParts = {
  readonly figure: HTMLElement;
  readonly frame: HTMLElement | null;
  readonly readout: HTMLElement | null;
  readonly tags: readonly TagParts[];
};
type TagParts = { readonly pin: HTMLElement | null; readonly stem: HTMLElement | null; readonly label: HTMLElement | null };

function passParts(root: HTMLElement, figure: HTMLElement): PassParts {
  const id = figure.dataset.pass ?? "";
  return {
    figure,
    frame: figure.querySelector<HTMLElement>('[data-views="frame"]'),
    readout: root.querySelector<HTMLElement>(`[data-views-readout="${id}"]`),
    tags: Array.from(figure.querySelectorAll<HTMLElement>('[data-views="tag"]'), (tag) => ({
      pin: tag.querySelector<HTMLElement>('[data-tag="pin"]'),
      stem: tag.querySelector<HTMLElement>('[data-tag="stem"]'),
      label: tag.querySelector<HTMLElement>('[data-tag="label"]'),
    })),
  };
}

/** Each tag lands on its point: the pin, then the stem draws up, then the label. */
function tagsIn(timeline: gsap.core.Timeline, tags: readonly TagParts[], at: number): void {
  tags.forEach((tag, index) => {
    const start = at + index * 0.16;
    timeline
      .fromTo(tag.pin, { autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: "power3.out" }, start)
      .fromTo(tag.stem, { autoAlpha: 0, scaleY: 0 }, { autoAlpha: 1, scaleY: 1, duration: 0.25, ease: "power2.out" }, start + 0.08)
      .fromTo(tag.label, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power3.out" }, start + 0.2);
  });
}

/**
 * The day pass settles from a slow zoom while its places are pinned one by
 * one; then the tags lift away, the night pass fades up over it and its
 * own places land. The pass readout follows.
 */
function buildViewsTimeline(timeline: gsap.core.Timeline, root: HTMLElement): void {
  const [day, night] = Array.from(root.querySelectorAll<HTMLElement>("[data-pass]"), (figure) => passParts(root, figure));
  if (!day || !night) return;

  timeline.fromTo(day.frame, { scale: 1.12 }, { scale: 1, duration: TURN + 0.5 }, 0);
  tagsIn(timeline, day.tags, 0.12);

  const dayTagParts = day.tags.flatMap((tag) => [tag.pin, tag.stem, tag.label]);
  timeline
    .to(dayTagParts, { autoAlpha: 0, duration: 0.2, ease: "power2.in" }, TURN)
    .fromTo(night.figure, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "power1.inOut" }, TURN)
    .fromTo(night.frame, { scale: 1.1 }, { scale: 1, duration: END - TURN }, TURN)
    .to(day.readout, { autoAlpha: 0, yPercent: -100, duration: 0.3, ease: "power2.in" }, TURN)
    .fromTo(night.readout, { autoAlpha: 0, yPercent: 100 }, { autoAlpha: 1, yPercent: 0, duration: 0.3, ease: "power3.out" }, TURN + 0.2);
  tagsIn(timeline, night.tags, TURN + 0.45);

  timeline.set({}, {}, END);
}

/**
 * Views pinned on every screen size. Reduced motion: no pin; the two
 * passes follow one another, every place already marked.
 */
export function useViewsSequence<T extends HTMLElement>() {
  return useScrollChapter<T>({ length: LENGTH, scrub: 1, pinNarrow: true, fallback: "none", build: buildViewsTimeline });
}
