"use client";

import Form from "next/form";
import { useCallback, useRef, useState } from "react";
import { BackgroundWord } from "@/components/ui/BackgroundWord";
import { IndexLabel, Label, LiveDot } from "@/components/ui/Label";
import { MaskText } from "@/components/ui/MaskText";
import { useFadeUp } from "@/hooks/useFadeUp";
import { useNearView } from "@/hooks/useNearView";
import { defaultMission, type Mission, type Slot, withChoice } from "@/domain/mission";
import { MissionQuote } from "./MissionQuote";
import { PlannerVisual } from "./PlannerVisual";
import type { View } from "./scene/views";
import { SentenceBuilder } from "./SentenceBuilder";
import { useManifest } from "@/hooks/useManifest";

/** Which slots move the camera: the suite flies to the station, the launch window back to the route. */
const viewForSlot: Partial<Record<Slot, View>> = { suite: "station", season: "route" };

/**
 * "Plan your orbit": the mission in one sentence, priced live, beside a
 * globe that answers it. The sentence is a GET form to /reserve, so the
 * choices arrive there prefilled, with or without JavaScript.
 */
export function Planner() {
  const [mission, setMission] = useState<Mission>(defaultMission);
  const [view, setView] = useState<View>("route");
  const reveal = useFadeUp<HTMLFormElement>();
  const section = useRef<HTMLElement>(null);
  const near = useNearView(section, "150% 0px");
  const { rates, departures, live } = useManifest(near);

  const choose = useCallback((slot: Slot, id: string) => {
    setMission((current) => withChoice(current, slot, id));
    const next = viewForSlot[slot];
    if (next) setView(next);
  }, []);

  return (
    <section
      ref={section}
      id="plan"
      aria-labelledby="plan-title"
      className="relative overflow-clip border-t border-hairline py-24 md:py-36"
    >
      <BackgroundWord className="-top-[0.18em] -right-[0.06em]">Orbit</BackgroundWord>

      <div className="relative container-page">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IndexLabel index={5} />
            <Label tone="muted">Plan your orbit</Label>
          </div>
          <Label tone="muted" className="inline-flex items-center gap-2">
            {live ? <LiveDot /> : null}
            {live ? "Live manifest" : "2031 – 2032 season"}
          </Label>
        </header>

        <Form
          ref={reveal}
          action="/reserve"
          aria-labelledby="plan-title"
          className="mt-10 grid gap-x-10 gap-y-12 md:mt-14 lg:grid-cols-12 lg:grid-rows-[auto_auto_1fr] xl:gap-x-16"
        >
          <MaskText
            id="plan-title"
            lines={["Plan your orbit."]}
            className="font-serif text-quote italic lg:col-span-6"
          />

          <div data-reveal className="lg:col-span-6 lg:col-start-7 lg:row-span-3 lg:row-start-1">
            <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
              <PlannerVisual mission={mission} view={view} onViewChange={setView} className="max-h-[78svh] lg:max-h-none" />
            </div>
          </div>

          <div data-reveal className="lg:col-span-6">
            <SentenceBuilder mission={mission} onChange={choose} />
          </div>

          <div data-reveal className="self-end lg:col-span-6 xl:col-span-5">
            <MissionQuote mission={mission} rates={rates} departures={departures} />
          </div>
        </Form>
      </div>
    </section>
  );
}
