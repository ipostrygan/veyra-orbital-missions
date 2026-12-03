"use client"

import { useNow } from "@/hooks/useNow"
import { formatUtcClock } from "@/lib/time"

/**
 * "10:40:12 UTC", ticking. Visual only (a ticking live region would be
 * noise); the column it sits in says what it is. Before hydration it shows
 * a placeholder of the same width.
 */
export function FooterClock() {
  const now = useNow()
  return (
    <span aria-hidden className="tabular-nums">
      <time dateTime={now?.toISOString()}>{now ? formatUtcClock(now) : "--:--:--"}</time>
      <span className="text-fg-subtle"> UTC</span>
    </span>
  )
}
