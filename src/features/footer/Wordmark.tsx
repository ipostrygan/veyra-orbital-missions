"use client";

import { useWordmarkLine } from "./hooks/useWordmarkLine";

/**
 * "VEYRA ——— ORBITAL", the loader's opening frame closing the page: the
 * words at the edges, the launch point at the centre, and the line
 * growing out of it as the footer scrolls into view. Decorative.
 */
export function Wordmark() {
  const ref = useWordmarkLine<HTMLDivElement>();

  return (
    <div
      ref={ref}
      aria-hidden
      className="relative flex items-center py-10 text-intro leading-none font-medium tracking-display select-none md:py-16"
    >
      <div className="flex w-1/2 items-center gap-3 pl-(--gutter) md:gap-6">
        <span>VEYRA</span>
        <span data-segment className="block h-px flex-1 origin-right bg-fg-muted" />
      </div>
      <div className="flex w-1/2 items-center gap-3 pr-(--gutter) md:gap-6">
        <span data-segment className="block h-px flex-1 origin-left bg-fg-muted" />
        <span>ORBITAL</span>
      </div>
      <span className="launch-point absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
}
