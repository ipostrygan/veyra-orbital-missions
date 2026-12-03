"use client";

import { useRef } from "react";
import { BackgroundWord } from "@/components/ui/BackgroundWord";
import { IndexLabel, Label, LiveDot } from "@/components/ui/Label";
import { MaskText } from "@/components/ui/MaskText";
import { useFadeUp } from "@/hooks/useFadeUp";
import { useNearView } from "@/hooks/useNearView";
import { useParallax } from "@/hooks/useParallax";
import { usePointerLight } from "@/hooks/usePointerLight";
import { MissionCard } from "./MissionCard";
import { useMissions } from "./hooks/useMissions";

/**
 * Chapter four, the missions: Orbit, Apogee and Zenith as three cards over
 * a giant faint "Missions". Prices come from GET /api/tiers once the
 * section is near; each card opens /reserve on its tier.
 */
export function Tiers() {
  const section = useRef<HTMLElement>(null);
  const near = useNearView(section, "150% 0px");
  const { missions, live } = useMissions(near);
  const word = useParallax<HTMLSpanElement>();
  const reveal = useFadeUp<HTMLDivElement>();
  const lights = usePointerLight<HTMLDivElement>();

  return (
    <section
      ref={section}
      id="missions"
      aria-labelledby="missions-title"
      className="relative overflow-clip border-t border-hairline py-24 md:py-36"
    >
      <BackgroundWord
        ref={word}
        className="top-[7%] left-1/2 -translate-x-1/2 [--bg-word-size:clamp(5rem,21vw,25rem)]"
      >
        Missions
      </BackgroundWord>

      <div className="relative container-page">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IndexLabel index={4} />
            <Label tone="muted">Missions</Label>
          </div>
          <Label tone="muted" className="inline-flex items-center gap-2">
            {live ? <LiveDot /> : null}
            {live ? "Live manifest" : "2031 season"}
          </Label>
        </header>

        <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-12 lg:items-end">
          <MaskText
            id="missions-title"
            lines={["Choose your", "altitude."]}
            className="font-serif text-quote italic lg:col-span-7"
          />
          <p className="max-w-md leading-relaxed text-fg-muted lg:col-span-4 lg:col-start-9">
            Every mission flies the same rocket to the same station. What changes is how long you stay, and how
            much of it is yours.
          </p>
        </div>

        <div ref={reveal} className="mt-14 md:mt-20">
          <div ref={lights} className="pointer-lights grid gap-4 lg:grid-cols-3">
            {missions.map((mission, index) => (
              <MissionCard key={mission.id} mission={mission} index={index} />
            ))}
          </div>
        </div>

        <Label className="mt-8 block">
          Per guest, before cabin supplements · nothing is charged to reserve
        </Label>
      </div>
    </section>
  );
}
