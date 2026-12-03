"use client";

import type { CSSProperties } from "react";
import { IndexLabel, Label } from "@/components/ui/Label";
import { chapters, handoverAt } from "./chapters";
import { JourneyChapter } from "./JourneyChapter";
import { JourneyHud } from "./JourneyHud";
import { JourneyVisual } from "./JourneyVisual";
import { SPHERE_CSS } from "./config";
import { useJourneySequence } from "./hooks/useJourneySequence";

/** Type sizes follow the sphere, so the copy always fits inside it. */
const sizing = {
  "--sphere": SPHERE_CSS,
  "--journey-title": "calc(var(--sphere) * 0.19)",
  "--journey-quote": "max(0.9375rem, calc(var(--sphere) * 0.05))",
} as CSSProperties;

/**
 * Chapter two: LAUNCH → ORBIT → STATION → RETURN in one pinned scene. Back
 * to front: a black-and-white photograph per chapter, the morphing sphere
 * in its rings of text, the chapter's title and quote inside the sphere,
 * and the instruments along the bottom.
 */
export function Journey() {
  const { ref, progress } = useJourneySequence<HTMLElement>();

  return (
    <section
      ref={ref}
      id="journey"
      aria-labelledby="journey-title"
      style={sizing}
      className="relative isolate overflow-clip bg-bg motion-safe:h-svh"
    >
      <JourneyVisual progress={progress} />
      {/*
        One scrim for all four chapters, between the sphere and the copy: it
        holds the title at AA contrast over the brightest of the looks. (Per
        chapter, the stacked copies would darken each other.)
      */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-15 grid place-items-center motion-reduce:hidden">
        <div className="aspect-square w-[calc(var(--sphere)*0.78)] rounded-full bg-[radial-gradient(closest-side,rgb(5_5_7/0.55),rgb(5_5_7/0.3)_60%,transparent)]" />
      </div>

      <ol className="motion-safe:absolute motion-safe:inset-0">
        {chapters.map((chapter, index) => (
          <JourneyChapter
            key={chapter.id}
            chapter={chapter}
            index={index}
            restsAt={handoverAt(index)}
          />
        ))}
      </ol>

      <JourneyHud />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30">
        <div className="container-page flex items-center gap-4 pt-[calc(var(--header-h)+1.5rem)]">
          <IndexLabel index={2} />
          <h2 id="journey-title" className="label-mono text-fg-muted">
            The journey <Label className="hidden sm:inline">· Pad to splashdown</Label>
          </h2>
        </div>
      </header>
    </section>
  );
}
