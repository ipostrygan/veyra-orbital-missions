"use client";

import { introPlayed } from "@/lib/intro/store";
import { COUNTDOWN_SECONDS } from "./utils/readout";
import { useIntroPhase } from "@/hooks/useIntroPhase";
import { useIntroSequence } from "./hooks/useIntroSequence";

/**
 * Black screen, "VEYRA" and "ORBITAL" at the edges, a 1px line growing
 * from the centre with real loading progress. Each half clips its word,
 * so on completion the words slide inward and are swallowed at the line,
 * which contracts into the orange launch point the hero takes over.
 * Shown by CSS only while <html data-intro> is "play" or "running", so it
 * is in place before hydration and never flashes for returning visitors.
 * Decorative: hidden from assistive tech, the page beneath stays readable.
 */
export function IntroLoader() {
  const phase = useIntroPhase();
  const { ref, finished } = useIntroSequence<HTMLDivElement>();

  if (finished || (phase === "done" && !introPlayed())) return null;

  return (
    <div ref={ref} aria-hidden className="intro-loader fixed inset-0 z-100 bg-bg select-none">
      <div className="absolute inset-x-0 top-[50svh] flex -translate-y-1/2 items-center text-intro leading-none font-medium tracking-display">
        <div className="flex w-1/2 items-center gap-3 pl-(--gutter) md:gap-6">
          <span className="block overflow-clip">
            <span data-intro-part="word-start" className="block">
              VEYRA
            </span>
          </span>
          <span data-intro-part="segment" className="intro-segment origin-right" />
        </div>
        <div className="flex w-1/2 items-center gap-3 pr-(--gutter) md:gap-6">
          <span data-intro-part="segment" className="intro-segment origin-left" />
          <span className="block overflow-clip">
            <span data-intro-part="word-end" className="block">
              ORBITAL
            </span>
          </span>
        </div>

        <span
          data-intro-part="dot"
          className="launch-point absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0"
        />

        <p
          data-intro-part="readout"
          className="label-mono absolute top-full left-1/2 mt-6 md:mt-10 -translate-x-1/2 whitespace-nowrap text-fg-muted tabular-nums"
        >
          T-00:00:0<span data-intro-part="countdown">{COUNTDOWN_SECONDS}</span>
          <span className="text-fg-subtle"> · </span>
          ALT <span data-intro-part="altitude">000</span> KM
          <span className="text-fg-subtle"> · </span>
          Systems nominal
        </p>
      </div>
    </div>
  );
}
