"use client";

import { useCallback, useRef } from "react";
import { useScrollChapter } from "@/hooks/useScrollChapter";
import { BEAT, handoverAt, JOURNEY_LENGTH } from "../chapters";
import type { JourneyProgress } from "../utils/progress";
import { formatTelemetry, type TelemetryReadout, telemetryAt } from "../utils/telemetry";

/** Pinned for this many viewport heights: a little over one per chapter. */
const LENGTH = 4.6;

type ChapterParts = {
  readonly photo: HTMLElement | null;
  readonly image: HTMLElement | null;
  readonly title: HTMLElement | null;
  readonly mark: HTMLElement | null;
  readonly credit: HTMLElement | null;
  readonly quote: HTMLElement | null;
  readonly words: NodeListOf<HTMLElement>;
};

function chapterParts(element: HTMLElement): ChapterParts {
  const part = (name: string) => element.querySelector<HTMLElement>(`[data-journey="${name}"]`);
  return {
    photo: part("photo"),
    image: element.querySelector<HTMLElement>('[data-journey="photo"] img'),
    title: part("title"),
    mark: part("mark"),
    credit: part("credit"),
    quote: part("quote"),
    words: element.querySelectorAll<HTMLElement>('[data-journey="quote"] [data-word]'),
  };
}

/** Words brighten one by one, 30% to full, across the first part of a chapter's rest. */
function revealWords(timeline: gsap.core.Timeline, words: NodeListOf<HTMLElement>, at: number): void {
  const span = BEAT.HOLD * 0.6;
  const each = 0.12;
  const stagger = words.length > 1 ? (span - each) / (words.length - 1) : 0;
  timeline.fromTo(words, { opacity: 0.3 }, { opacity: 1, duration: each, stagger, ease: "none" }, at);
}

/** Writes the readout only when a value changes: scrubbing calls this every tick. */
function telemetryWriter(root: HTMLElement): (position: number) => void {
  const fields = (["altitude", "velocity", "day"] as const).map((key) => ({
    key,
    element: root.querySelector<HTMLElement>(`[data-telemetry="${key}"]`),
  }));
  let last: TelemetryReadout | null = null;
  return (position) => {
    const next = formatTelemetry(telemetryAt(position));
    for (const { key, element } of fields) {
      if (element && next[key] !== last?.[key]) element.textContent = next[key];
    }
    last = next;
  };
}

/**
 * The journey timeline, in chapters (0 to JOURNEY_LENGTH). Each chapter
 * rests for BEAT.HOLD, during which its quote brightens word by word and
 * its photograph keeps zooming; then over BEAT.MOVE the sphere burns
 * through to the next look, the rings swing to their next pose, the
 * photographs crossfade, the title leaves upward through its mask and the
 * next rises into it. The index, progress bar and telemetry follow the
 * playhead throughout.
 */
function buildJourneyTimeline(timeline: gsap.core.Timeline, root: HTMLElement, progress: JourneyProgress): void {
  const parts = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]"), chapterParts);
  const index = root.querySelector<HTMLElement>('[data-journey="index"]');
  const steps = root.querySelectorAll<HTMLElement>('[data-journey="step"]');
  const bar = root.querySelector<HTMLElement>('[data-journey="progress"]');
  const head = root.querySelector<HTMLElement>('[data-journey="head"]');
  const { MOVE } = BEAT;

  // Playhead for the scene, and the instruments that follow it.
  timeline
    .fromTo(progress, { position: 0 }, { position: JOURNEY_LENGTH, duration: JOURNEY_LENGTH }, 0)
    .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: JOURNEY_LENGTH }, 0)
    .fromTo(head, { left: "0%" }, { left: "100%", duration: JOURNEY_LENGTH }, 0);
  const writeTelemetry = telemetryWriter(root);
  writeTelemetry(0);
  timeline.eventCallback("onUpdate", () => writeTelemetry(timeline.time()));

  parts.forEach((chapter, i) => {
    // Every photograph zooms slowly across the whole time it is on screen.
    const shownFrom = i === 0 ? 0 : handoverAt(i - 1);
    const shownUntil = Math.min(handoverAt(i) + MOVE, JOURNEY_LENGTH);
    if (chapter.image) {
      timeline.fromTo(chapter.image, { scale: 1.04 }, { scale: 1.16, duration: shownUntil - shownFrom }, shownFrom);
    }
  });
  revealWords(timeline, parts[0]!.words, 0.04);

  for (let i = 0; i < parts.length - 1; i += 1) {
    const out = parts[i]!;
    const next = parts[i + 1]!;
    const at = handoverAt(i);

    // A value tweened more than once goes through `to`: a `fromTo` would
    // stamp its start value on the page as soon as the timeline is built.
    timeline
      .to(progress, { chapter: i + 1, duration: MOVE, ease: "power2.inOut" }, at)
      // Out: the title lifts out of its mask, the rest dims away.
      .to(out.title, { yPercent: -110, duration: MOVE * 0.5, ease: "power3.in" }, at)
      .to([out.mark, out.quote, out.credit], { opacity: 0, y: -14, duration: MOVE * 0.45, ease: "power2.in" }, at)
      .to(out.photo, { opacity: 0, duration: MOVE }, at)
      // In: the photograph fades up beneath, then the title rises into place.
      .fromTo(next.photo, { opacity: 0 }, { opacity: 1, duration: MOVE }, at)
      .fromTo(
        next.title,
        { yPercent: 110, opacity: 1 },
        { yPercent: 0, opacity: 1, duration: MOVE * 0.65, ease: "expo.out" },
        at + MOVE * 0.4,
      )
      .fromTo(
        [next.mark, next.quote, next.credit],
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: MOVE * 0.5, ease: "power3.out" },
        at + MOVE * 0.5,
      )
      .to(index, { yPercent: (-100 * (i + 1)) / parts.length, duration: MOVE, ease: "power3.inOut" }, at)
      .to(steps[i + 1] ?? [], { opacity: 1, duration: MOVE * 0.5 }, at + MOVE * 0.5);
    revealWords(timeline, next.words, at + MOVE * 0.85);
  }
}

/**
 * The journey as one pinned chapter on every screen size (each chapter
 * fits a phone). `progress` drives the 3D scene. Reduced motion: no pin and
 * no timeline; the chapters follow one another as still panels.
 */
export function useJourneySequence<T extends HTMLElement>() {
  const progress = useRef<JourneyProgress>({ chapter: 0, position: 0 });
  const build = useCallback(
    (timeline: gsap.core.Timeline, root: HTMLElement) => buildJourneyTimeline(timeline, root, progress.current),
    [],
  );
  const ref = useScrollChapter<T>({ length: LENGTH, scrub: 1, pinNarrow: true, fallback: "none", build });
  return { ref, progress };
}
