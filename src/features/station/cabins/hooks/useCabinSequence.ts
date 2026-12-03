"use client";

import { useScrollChapter } from "@/hooks/useScrollChapter";

/** Timeline beats: each cabin grows for GROW, then rests for REST. */
const GROW = 1;
const REST = 0.4;
/** Where cabin `index` starts growing. */
const growAt = (index: number): number => index * (GROW + REST);
/** Pinned for this many viewport heights. */
const LENGTH = 3.4;

type SlotName = "small" | "large" | "thumb";
type Box = { left: number; top: number; width: number; height: number };

type CabinParts = {
  readonly card: HTMLElement;
  readonly media: HTMLElement | null;
  readonly shade: HTMLElement | null;
  readonly caption: HTMLElement | null;
};

function cabinParts(item: HTMLElement): CabinParts | null {
  const part = (name: string) => item.querySelector<HTMLElement>(`[data-cabin-part="${name}"]`);
  const card = part("card");
  return card ? { card, media: part("media"), shade: part("shade"), caption: part("caption") } : null;
}

/**
 * Tween values that place a card on a slot. The slots are empty boxes laid
 * out in CSS (so every breakpoint is CSS's job); the values are functions,
 * so they are measured again whenever ScrollTrigger refreshes.
 */
function slotPlacer(area: HTMLElement): (name: SlotName) => { [K in keyof Box]: () => number } {
  const measure = (name: SlotName): Box => {
    const slot = area.querySelector<HTMLElement>(`[data-cabin-slot="${name}"]`);
    if (!slot) return { left: 0, top: 0, width: 0, height: 0 };
    const outer = area.getBoundingClientRect();
    const inner = slot.getBoundingClientRect();
    return { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height };
  };
  return (name) => ({
    left: () => measure(name).left,
    top: () => measure(name).top,
    width: () => measure(name).width,
    height: () => measure(name).height,
  });
}

/**
 * The cabins timeline. The first card grows from a small portrait into the
 * large frame. Every later card waits as the thumbnail bottom-right, then
 * grows out of it over the one before, which dims and settles back. Captions
 * hand over as each card lands. Only the card boxes are laid out per frame:
 * one small element each, and the photograph inside only scales.
 */
function buildCabinsTimeline(timeline: gsap.core.Timeline, root: HTMLElement): void {
  const area = root.querySelector<HTMLElement>('[data-cabins="area"]');
  if (!area) return;
  const place = slotPlacer(area);
  const cabins = Array.from(root.querySelectorAll<HTMLElement>("[data-cabin]"), cabinParts).filter(
    (parts): parts is CabinParts => parts !== null,
  );

  cabins.forEach((cabin, index) => {
    const at = growAt(index);
    const grow = { duration: GROW, ease: "power3.inOut" } as const;

    timeline
      .fromTo(cabin.card, place(index === 0 ? "small" : "thumb"), { ...place("large"), ...grow }, at)
      .fromTo(cabin.media, { scale: 1.35 }, { scale: 1, ...grow }, at);

    const previous = cabins[index - 1];
    if (previous) {
      timeline
        .to(previous.shade, { opacity: 0.7, duration: GROW, ease: "power2.in" }, at)
        .to(previous.media, { scale: 1.08, duration: GROW, ease: "power2.in" }, at)
        .to(previous.caption, { autoAlpha: 0, y: -16, duration: GROW * 0.3, ease: "power2.in" }, at)
        .fromTo(
          cabin.caption,
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: GROW * 0.4, ease: "power3.out" },
          at + GROW * 0.6,
        );
    }

    // The next cabin's thumbnail arrives once this one is under way.
    const next = cabins[index + 1];
    if (next && index > 0) {
      timeline.fromTo(
        next.card,
        { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: GROW * 0.4, ease: "power3.out" },
        at + GROW * 0.55,
      );
    }
  });

  // Rest on the last cabin before the pin lets go.
  timeline.set({}, {}, growAt(cabins.length - 1) + GROW + REST);
}

/**
 * Cabins pinned on every screen size (the stage is laid out to fit a
 * phone). Reduced motion: no pin and no timeline; the cabins follow one
 * another as a plain list.
 */
export function useCabinSequence<T extends HTMLElement>() {
  return useScrollChapter<T>({
    length: LENGTH,
    scrub: 1,
    pinNarrow: true,
    fallback: "none",
    build: buildCabinsTimeline,
  });
}
