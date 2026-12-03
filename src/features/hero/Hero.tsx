"use client";

import { CtaLink } from "@/components/ui/CtaLink";
import { IndexLabel, Label } from "@/components/ui/Label";
import { MaskText } from "@/components/ui/MaskText";
import { SplitWords } from "@/components/ui/SplitWords";
import { HeroVisual } from "./HeroVisual";
import { useHeroSequence } from "./hooks/useHeroSequence";

/**
 * Chapter one. First screen: the headline over the top of the planet.
 * Scrolling (pinned): the copy blurs away, Earth rises to fill the screen
 * and a statement surfaces word by word. With reduced motion the statement
 * simply follows the first screen.
 */
export function Hero() {
  const { ref, progress } = useHeroSequence<HTMLElement>();

  return (
    <section ref={ref} id="top" aria-labelledby="hero-title" className="relative isolate overflow-clip">
      <HeroVisual progress={progress} />

      <div className="relative flex min-h-svh flex-col pt-(--header-h)">
        <div className="container-page flex flex-1 flex-col gap-10 pt-8 pb-[27svh] md:pt-12">
          <div
            data-hero="meta"
            className="intro-reveal flex items-start justify-between [--intro-delay:1s] intro-pending:translate-y-3 intro-pending:opacity-0"
          >
            <IndexLabel index={1} />
            <Label className="text-right">
              408 km · 51.6° incl.
              <br />
              92 min / orbit
            </Label>
          </div>

          <div data-hero="copy" className="mt-auto flex flex-col gap-8 md:gap-10">
            <MaskText
              as="h1"
              id="hero-title"
              trigger="mount"
              delay={0.5}
              lines={["The quietest room", "in the universe."]}
              className="text-display-hero font-medium"
            />
            <div className="intro-reveal flex flex-col gap-6 [--intro-delay:0.9s] intro-pending:translate-y-4 intro-pending:opacity-0">
              <Label tone="muted" className="tabular-nums">
                7 nights · 408 km · First departure 2031
              </Label>
              <div className="flex flex-wrap items-center gap-3">
                <CtaLink href="/reserve">Reserve a seat</CtaLink>
                <CtaLink href="#journey" variant="ghost" arrow={false}>
                  Discover the journey
                </CtaLink>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        data-hero="view"
        // Overlays the copy while invisible: never let it take the CTAs' clicks.
        className="pointer-events-none relative flex min-h-svh items-center justify-center py-24 motion-safe:absolute motion-safe:inset-0 motion-safe:opacity-0"
      >
        {/* Darkens the planet just enough behind the type for AA contrast. */}
        <div
          aria-hidden
          className="absolute inset-0 motion-reduce:hidden bg-[radial-gradient(ellipse_55%_45%_at_50%_50%,rgb(5_5_7/0.62),rgb(5_5_7/0.25)_60%,transparent_85%)]"
        />
        <div className="container-page relative flex flex-col items-center gap-8 text-center md:gap-10">
          <p data-hero="statement" className="max-w-[17ch] text-display-md font-medium text-balance">
            <SplitWords text="Sixteen sunrises a day. One view that rearranges everything." />
          </p>
          <p data-hero="caption" className="max-w-md font-serif text-[clamp(1.25rem,1.9vw,1.75rem)] leading-snug text-balance text-fg-muted italic">
            Every ninety-two minutes, the dark gives way again.
          </p>
        </div>
      </div>
    </section>
  );
}
