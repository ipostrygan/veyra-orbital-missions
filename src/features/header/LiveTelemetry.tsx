"use client"

import { Label, LiveDot } from "@/components/ui/Label"
import { useNow } from "@/hooks/useNow"
import { site } from "@/lib/site"
import { daysUntil, formatDaysToGo, formatUtcTime } from "@/lib/time"

/**
 * "UTC 19:45 · T-1,486 DAYS": live UTC clock and days to first launch.
 * Both tick, so neither is an aria-live region; screen readers get a
 * static description instead. Before hydration both render placeholders
 * of the same width (tabular figures), so nothing shifts.
 */
export function LiveTelemetry() {
  const now = useNow()
  const clock = now ? formatUtcTime(now) : "--:--"
  const countdown = now ? formatDaysToGo(daysUntil(now, site.firstLaunch)) : "T-–,––– days"

  return (
    <Label
      tone="muted"
      className="inline-flex items-center gap-2 whitespace-nowrap tabular-nums"
      aria-label={`First launch on ${site.firstLaunch.toUTCString()}`}
    >
      <LiveDot className="mr-1" />
      <span aria-hidden className="hidden xs:inline">
        <span className="text-fg-subtle">UTC </span>
        <time dateTime={now?.toISOString()}>{clock}</time>
        <span className="text-fg-subtle"> · </span>
      </span>
      <span aria-hidden>{countdown}</span>
    </Label>
  )
}
