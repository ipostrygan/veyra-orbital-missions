"use client";

import { useEffect, useState } from "react";
import { CtaButton } from "@/components/ui/CtaLink";
import { Label } from "@/components/ui/Label";
import { useIntroPhase } from "@/features/intro/hooks/useIntroPhase";
import { setConsent, useConsent } from "./consent";

/** Long enough after the hand-off that the hero lands first. */
const DELAY_MS = 2400;

/**
 * A small card, bottom left, until the visitor answers. Not modal: it never
 * takes focus or blocks the page. Rises in with `@starting-style`, so
 * reduced motion gets it in place at once.
 */
export function ConsentBanner() {
  const consent = useConsent();
  const phase = useIntroPhase();
  const [due, setDue] = useState(false);

  useEffect(() => {
    if (phase !== "done" || due) return;
    const timer = setTimeout(() => setDue(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, due]);

  if (consent !== null || !due) return null;

  return (
    <section
      aria-label="Cookie consent"
      className="fixed right-4 bottom-4 left-4 z-30 flex flex-col gap-4 rounded-md border border-hairline-strong bg-surface-2/90 p-5 backdrop-blur-md transition-[opacity,translate] duration-1000 ease-out-expo starting:translate-y-6 starting:opacity-0 sm:right-auto sm:w-[22rem]"
    >
      <Label tone="muted">Cookies · 001</Label>
      <p className="text-[0.9375rem] leading-snug text-fg">
        Just analytics. <span className="text-fg-muted">No tracking you to orbit.</span>
      </p>
      <div className="flex gap-2">
        <CtaButton size="sm" arrow={false} onClick={() => setConsent("granted")}>
          Fine by me
        </CtaButton>
        <CtaButton size="sm" arrow={false} variant="ghost" onClick={() => setConsent("denied")}>
          No thanks
        </CtaButton>
      </div>
    </section>
  );
}
