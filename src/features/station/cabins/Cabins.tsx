"use client";

import Image from "next/image";
import { useState } from "react";
import { IndexLabel, Label } from "@/components/ui/Label";
import { useMaskReveal } from "@/hooks/useMaskReveal";
import { useNearView } from "@/hooks/useNearView";
import { cn } from "@/lib/cn";
import { CabinCaption } from "./CabinCaption";
import { CabinDetail } from "./CabinDetail";
import { useCabins } from "./hooks/useCabins";
import { useCabinSequence } from "./hooks/useCabinSequence";

/*
 * The stage's three slots. Each class string places one empty slot box, and
 * the card that starts on that slot wears the same string, so the server
 * HTML already matches the timeline's first frame. Motion only: with
 * reduced motion the cabins are a plain list and none of this applies.
 * Card over caption up to 1024px (portrait tablets included), side by side above.
 */
const slots = {
  large:
    "motion-safe:absolute motion-safe:inset-x-0 motion-safe:top-0 motion-safe:h-[60%] lg:motion-safe:left-[27%] lg:motion-safe:right-[12%] lg:motion-safe:h-full",
  small:
    "motion-safe:absolute motion-safe:top-[6%] motion-safe:left-[29%] motion-safe:w-[42%] motion-safe:aspect-[3/4] lg:motion-safe:top-auto lg:motion-safe:bottom-0 lg:motion-safe:left-[48%] lg:motion-safe:w-[18%]",
  thumb:
    "motion-safe:absolute motion-safe:right-0 motion-safe:bottom-0 motion-safe:w-[20%] motion-safe:aspect-[3/4] lg:motion-safe:w-[7.5%]",
} as const;

const caption =
  "motion-safe:absolute motion-safe:inset-x-0 motion-safe:bottom-0 motion-safe:right-[24%] motion-safe:top-[64%] lg:motion-safe:top-auto lg:motion-safe:right-auto lg:motion-safe:w-[23%]";

/**
 * "Nowhere to go but up": the cabins as one pinned stage. A huge headline
 * holds the top while a small portrait card grows into a large frame; the
 * next cabin waits as a thumbnail bottom-right and grows out of it in turn.
 * Figures come from GET /api/cabins.
 */
export function Cabins() {
  const stage = useCabinSequence<HTMLDivElement>();
  const headline = useMaskReveal<HTMLHeadingElement>();
  const near = useNearView(stage, "200% 0px");
  const { cabins, source } = useCabins(near);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const openCabin = cabins.find((cabin) => cabin.slug === openSlug) ?? null;

  return (
    <div
      ref={stage}
      className="relative flex flex-col gap-10 pt-32 pb-24 motion-safe:h-svh motion-safe:gap-0 motion-safe:overflow-clip motion-safe:pt-0 motion-safe:pb-0"
    >
      <header className="container-page motion-safe:pt-[calc(var(--header-h)+1.5rem)]">
        <div className="flex items-center gap-4">
          <IndexLabel index={3} />
          <Label tone="muted">The station · Suites</Label>
        </div>
        {/* Two masked lines on phones, one line from 768px. */}
        <h2
          ref={headline}
          id="station-title"
          className="mt-4 text-display-lg font-medium md:mt-5 md:whitespace-nowrap"
        >
          <span className="mask-line md:inline-block">
            <span className="block will-change-transform">Nowhere to go</span>
          </span>{" "}
          <span className="mask-line md:inline-block">
            <span className="block will-change-transform">but up.</span>
          </span>
        </h2>
      </header>

      <div className="container-page motion-safe:min-h-0 motion-safe:flex-1 motion-safe:pt-6 motion-safe:pb-(--gutter) lg:motion-safe:pt-10">
        <div data-cabins="area" className="motion-safe:relative motion-safe:h-full">
          {(["large", "small", "thumb"] as const).map((name) => (
            <div key={name} aria-hidden data-cabin-slot={name} className={cn("invisible motion-reduce:hidden", slots[name])} />
          ))}

          <ol aria-label="Featured suites" className="flex flex-col gap-20">
            {cabins.map((cabin, index) => (
              <li
                key={cabin.slug}
                data-cabin={index}
                className={cn(
                  "grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end md:gap-10",
                  // With motion every item is a layer over the whole stage.
                  "motion-safe:pointer-events-none motion-safe:absolute motion-safe:inset-0 motion-safe:block",
                )}
              >
                <div
                  data-cabin-part="card"
                  style={{ zIndex: index + 1 }}
                  className={cn(
                    "relative aspect-[4/3] overflow-clip rounded-xs bg-surface md:order-2",
                    "motion-safe:aspect-auto",
                    index === 0 ? slots.small : slots.thumb,
                    index > 1 && "motion-safe:invisible motion-safe:opacity-0",
                  )}
                >
                  <div data-cabin-part="media" className="absolute inset-0 will-change-transform">
                    <Image
                      src={cabin.photo}
                      alt={cabin.alt}
                      fill
                      sizes="(min-width: 48rem) 62vw, 100vw"
                      placeholder="blur"
                      className="object-cover"
                      style={{ objectPosition: cabin.focus }}
                    />
                  </div>
                  <div data-cabin-part="shade" aria-hidden className="absolute inset-0 bg-bg opacity-0" />
                </div>

                <CabinCaption
                  cabin={cabin}
                  index={index}
                  total={cabins.length}
                  live={source === "live"}
                  onExplore={() => setOpenSlug(cabin.slug)}
                  className={cn(
                    "motion-safe:pointer-events-auto",
                    caption,
                    index > 0 && "motion-safe:invisible motion-safe:opacity-0",
                  )}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>

      <CabinDetail cabin={openCabin} onClose={() => setOpenSlug(null)} />
    </div>
  );
}
