"use client"

import type { Departure } from "@/contracts"
import { CountTo } from "@/components/ui/CountTo"
import { CtaButton } from "@/components/ui/CtaLink"
import { Label, LiveDot } from "@/components/ui/Label"
import {
  canBoard,
  departuresIn,
  describeMission,
  experienceOf,
  type Mission,
  partyOf,
  quoteMission,
  type Rates,
  type Season,
  seasonOf,
  suiteOf,
  tierOf,
} from "@/domain/mission"
import { formatCount, formatDay, formatPrice, formatSupplement, formatUsd } from "@/lib/format"

type MissionQuoteProps = {
  readonly mission: Mission
  readonly rates: Rates
  readonly departures: readonly Departure[] | null
}

/** Mid-roll the figure moves in round thousands, so it reads as a price, not a counter. */
const formatRolling = (value: number): string => formatUsd(Math.round(value / 1000) * 1000)

/**
 * The live price of the sentence above it, the next departure that can
 * take the party, and the way on to /reserve (the form's submit).
 */
export function MissionQuote({ mission, rates, departures }: MissionQuoteProps) {
  const quote = quoteMission(mission, rates)
  const suite = suiteOf(mission)
  const experience = experienceOf(mission)
  const { guests } = partyOf(mission)

  const lines = [
    { label: `${tierOf(mission).name} · ${guests} × ${quote.nights} nights`, value: formatPrice(quote.stayUsd) },
    { label: suite.name, value: formatSupplement(quote.suiteUsd) },
    { label: experience.name, value: formatSupplement(quote.experienceUsd) },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* The rolling figure is visual; this is what a screen reader hears, once, after each change. */}
      <p className="sr-only" aria-live="polite">
        {`${describeMission(mission)} ${quote.totalUsd === null ? "Priced on request." : `${formatUsd(quote.totalUsd)} in total.`}`}
      </p>

      <div className="flex flex-col gap-3">
        <Label tone="muted">Your mission · estimate</Label>
        <p aria-hidden className="text-display-md font-medium tabular-nums">
          {quote.totalUsd === null ? "On request" : <CountTo value={quote.totalUsd} format={formatRolling} />}
        </p>
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 border-t border-hairline pt-4">
        {lines.map((line) => (
          <div key={line.label} className="contents">
            <dt className="label-mono text-fg-subtle">{line.label}</dt>
            <dd className="label-mono text-right text-fg-muted tabular-nums">{line.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col items-start gap-5">
        <DepartureLine season={seasonOf(mission)} guests={guests} departures={departures} />
        <CtaButton type="submit">
          Reserve this mission
        </CtaButton>
      </div>
    </div>
  )
}

const seats = (count: number): string => `${formatCount(count, "seat", "seats")} left`

/** The first departure in the window that can take the whole party, live from GET /api/departures. */
function DepartureLine({
  season,
  guests,
  departures,
}: {
  readonly season: Season
  readonly guests: number
  readonly departures: readonly Departure[] | null
}) {
  if (!departures) {
    return <Label>Launch window · {season.window}</Label>
  }
  const next = departuresIn(season, departures).find((departure) => canBoard(departure, guests))
  if (!next) {
    return (
      <Label tone="muted">
        {season.window} · fully booked
        <span className="block text-fg-subtle">Choose another window on the next step</span>
      </Label>
    )
  }
  return (
    <Label tone="muted" className="inline-flex items-center gap-2">
      <LiveDot />
      <span>
        {next.code} · {formatDay(next.launchDate)}
        <span className="text-fg-subtle"> · {seats(next.seatsRemaining)}</span>
      </span>
    </Label>
  )
}
