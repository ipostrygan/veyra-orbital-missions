"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import { type ViewPass, type ViewTag, passes } from "./data";
import { useViewsSequence } from "./hooks/useViewsSequence";

/**
 * Sizes the photograph's frame to cover its figure (a size container) at
 * the photograph's own aspect ratio, keeping `focus` as central as the
 * edges allow. Pins are placed in percentages of the frame, so they stay
 * on their points at any screen shape.
 */
function coverFrame({ photo, focus }: ViewPass): CSSProperties {
  const ratio = photo.width / photo.height;
  const width = `max(100cqw, 100cqh * ${ratio})`;
  const height = `max(100cqh, 100cqw / ${ratio})`;
  return {
    width,
    height,
    left: `clamp(100cqw - ${width}, 50cqw - ${width} * ${focus.x}, 0px)`,
    top: `clamp(100cqh - ${height}, 50cqh - ${height} * ${focus.y}, 0px)`,
    transformOrigin: `${focus.x * 100}% ${focus.y * 100}%`,
  };
}

/** Hidden until the timeline brings it in (motion only). */
const waiting = "motion-safe:invisible motion-safe:opacity-0";

/**
 * Views: the Earth from the observation deck, full bleed, with places
 * pinned to their points. One pinned frame crossfades from the day pass to
 * the night pass.
 */
export function Views() {
  const ref = useViewsSequence<HTMLElement>();

  return (
    <section
      ref={ref}
      aria-labelledby="views-title"
      className="relative isolate bg-bg motion-safe:h-svh motion-safe:overflow-clip"
    >
      {passes.map((pass, index) => (
        <figure
          key={pass.id}
          data-pass={pass.id}
          className={cn(
            "relative h-svh overflow-clip [container-type:size] motion-safe:absolute motion-safe:inset-0",
            index > 0 && waiting,
          )}
        >
          <div data-views="frame" className="absolute will-change-transform" style={coverFrame(pass)}>
            <Image
              src={pass.photo}
              alt={pass.alt}
              fill
              sizes="(max-aspect-ratio: 3/2) 152vh, 100vw"
              placeholder="blur"
              className="object-cover"
            />
            <ul aria-label={`Places on the ${pass.id} pass`} className="absolute inset-0">
              {pass.tags.map((tag) => (
                <ViewTagPin key={tag.name} tag={tag} />
              ))}
            </ul>
          </div>
          <figcaption className="absolute bottom-6 left-(--gutter) z-10 flex flex-col gap-1 motion-safe:sr-only">
            <Label tone="muted">{pass.label}</Label>
            <Label>Photo · {pass.credit}</Label>
          </figcaption>
        </figure>
      ))}

      {/* Shade for legibility, above the photographs and under the copy. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-b from-bg/85 via-bg/10 via-40% to-bg/80 motion-reduce:hidden"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 motion-reduce:relative">
        <div className="container-page flex flex-col gap-4 pt-[calc(var(--header-h)+1.5rem)] motion-reduce:pt-24 motion-reduce:pb-12">
          <Label tone="muted">Views · From the observation deck</Label>
          <h3 id="views-title" className="max-w-[16ch] font-serif text-quote italic">
            Every window faces home.
          </h3>
        </div>
      </div>

      {/* The pass readout: the same text as each figure's caption, animated. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 motion-reduce:hidden"
      >
        <div className="container-page flex flex-col gap-4 pb-6 md:flex-row md:items-end md:justify-between md:gap-6 md:pb-8">
          <p className="max-w-[34ch] text-sm leading-relaxed text-fg-muted">
            Sixteen sunrises a day, and a different coastline under every one.
          </p>
          <div className="grid shrink-0 overflow-clip md:text-right">
            {passes.map((pass, index) => (
              <div
                key={pass.id}
                data-views-readout={pass.id}
                className={cn("col-start-1 row-start-1 flex flex-col gap-1", index > 0 && waiting)}
              >
                <Label tone="muted">{pass.label}</Label>
                <Label>Photo · {pass.credit}</Label>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** A place on the photograph: a pin on the point, a hairline stem, the mono label above. */
function ViewTagPin({ tag }: { readonly tag: ViewTag }) {
  const left = tag.side === "left";
  return (
    <li
      data-views="tag"
      className={cn("absolute", tag.wideOnly && "max-md:sr-only")}
      style={{ left: `${tag.x * 100}%`, top: `${tag.y * 100}%` }}
    >
      <span
        data-tag="pin"
        aria-hidden
        className={cn("absolute -top-1.5 -left-1.5 grid size-3 place-items-center rounded-full border border-accent", waiting)}
      >
        <span className="size-1 rounded-full bg-accent" />
      </span>
      <span
        data-tag="stem"
        aria-hidden
        className={cn("absolute bottom-2 left-0 h-12 w-px origin-bottom bg-fg/50 md:h-16", waiting)}
      />
      <span
        data-tag="label"
        className={cn(
          "absolute bottom-14 flex flex-col gap-0.5 rounded-xs bg-bg/55 px-2.5 py-1.5 whitespace-nowrap backdrop-blur-sm md:bottom-18",
          left ? "right-0 items-end text-right" : "left-0",
          waiting,
        )}
      >
        <span className="label-mono text-fg">{tag.name}</span>
        <span className="label-mono text-fg-subtle">{tag.detail}</span>
      </span>
    </li>
  );
}
