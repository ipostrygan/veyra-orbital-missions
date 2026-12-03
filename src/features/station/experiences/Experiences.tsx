"use client";

import { type CSSProperties, useState } from "react";
import { Label } from "@/components/ui/Label";
import { useMaskReveal } from "@/hooks/useMaskReveal";
import { cn } from "@/lib/cn";
import { ExperienceCard } from "./ExperienceCard";
import { ExperienceDetail } from "./ExperienceDetail";
import { experiences } from "./data";
import { FIELD_PERSPECTIVE, useMicrogravity } from "./hooks/useMicrogravity";

/** The field is a size container, so the cards' resting places are fractions of it. */
const fieldStyle = { perspective: `${FIELD_PERSPECTIVE}px` } as CSSProperties;

/**
 * "Weightless, by design": six experience cards floating around a centred
 * headline, as if in microgravity. The cursor pushes them; choosing one
 * brings it forward and opens its detail. Below 768px they are a swipeable
 * row; with reduced motion they hold still in their places.
 */
export function Experiences() {
  const [focused, setFocused] = useState<number | null>(null);
  const field = useMicrogravity<HTMLDivElement>(focused);
  const headline = useMaskReveal<HTMLHeadingElement>();

  return (
    <section aria-labelledby="experiences-title" className="relative isolate overflow-clip bg-bg py-24 md:py-0">
      <div
        ref={field}
        style={fieldStyle}
        className="relative md:h-svh md:min-h-[44rem] md:[container-type:size]"
      >
        <header
          className={cn(
            "container-page flex flex-col gap-5",
            "md:pointer-events-none md:absolute md:inset-0 md:items-center md:justify-center md:text-center",
            "transition-[opacity,filter] duration-1000 ease-out-expo",
            focused !== null && "md:opacity-0 md:blur-sm",
          )}
        >
          <Label tone="muted">Experiences · On board</Label>
          <h3 ref={headline} id="experiences-title" className="text-display-lg font-medium">
            <span className="mask-line">
              <span className="block will-change-transform">Weightless,</span>
            </span>
            <span className="mask-line">
              <span className="block will-change-transform">by design.</span>
            </span>
          </h3>
          <p className="max-w-[36ch] text-base leading-relaxed text-fg-muted">
            Six things you can only do at four hundred kilometres.{" "}
            <span className="md:hidden">Swipe through, tap one to open it.</span>
            <span className="hidden md:inline">Choose one to look closer.</span>
          </p>
        </header>

        <ul
          data-field="stage"
          aria-label="Experiences"
          className={cn(
            "mt-12 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-(--gutter) pb-2 scroll-px-(--gutter) [scrollbar-width:none]",
            "md:absolute md:inset-0 md:m-0 md:block md:overflow-visible md:p-0 md:transform-3d",
          )}
        >
          {experiences.map((experience, index) => (
            <li
              key={experience.id}
              data-float
              style={
                {
                  "--x": experience.orbit.x,
                  "--y": experience.orbit.y,
                  "--z": experience.orbit.z,
                } as CSSProperties
              }
              className={cn(
                "w-[68vw] max-w-72 shrink-0 snap-start",
                "md:absolute md:top-1/2 md:left-1/2 md:w-[clamp(10rem,12vw,14.5rem)] md:max-w-none md:-translate-1/2 md:will-change-transform",
                // Resting place before (and without) the simulation.
                "md:[transform:translate3d(calc(var(--x)*100cqw),calc(var(--y)*100cqh),calc(var(--z)*1px))]",
              )}
            >
              <ExperienceCard experience={experience} index={index} onOpen={() => setFocused(index)} />
            </li>
          ))}
        </ul>
      </div>

      <ExperienceDetail
        experience={focused === null ? null : (experiences[focused] ?? null)}
        onClose={() => setFocused(null)}
      />
    </section>
  );
}
