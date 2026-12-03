"use client";

import { useState } from "react";
import type { Departure } from "@/contracts";
import { CountTo } from "@/components/ui/CountTo";
import { Label, LiveDot } from "@/components/ui/Label";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import {
  experienceOf,
  type Mission,
  partyOf,
  type Quote,
  suiteOf,
  tierOf,
} from "@/domain/mission";
import { formatDay, formatGuests, formatPrice, formatSupplement, formatUsd } from "@/lib/format";

type SummaryProps = {
  readonly mission: Mission;
  readonly departure: Departure | null;
  readonly departuresLoading: boolean;
  readonly quote: Quote;
  /** True once the figures came from the API. */
  readonly live: boolean;
};

/**
 * The reservation so far and its live price. The total rolls to each new
 * figure; screen readers get it once, from a polite live region, rather
 * than every frame of the roll.
 */
export function SummaryCard({ mission, departure, departuresLoading, quote, live, titleId }: SummaryProps & { readonly titleId: string }) {
  const tier = tierOf(mission);
  const suite = suiteOf(mission);
  const experience = experienceOf(mission);
  const { guests } = partyOf(mission);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex items-center justify-between gap-4">
        <h2 id={titleId} className="label-mono text-fg-muted">
          Your mission
        </h2>
        <Label tone="muted" className={cn("inline-flex items-center gap-2 transition-opacity duration-700", !live && "opacity-0")}>
          <LiveDot /> Manifest
        </Label>
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-serif text-quote italic">{tier.name}</p>
        <p className="label-mono text-fg-subtle">
          {tier.nights} nights · {formatGuests(guests)}
        </p>
      </div>

      <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-2.5 border-t border-hairline pt-5">
        <dt className="label-mono text-fg-subtle">Flight</dt>
        <dd className="label-mono text-fg tabular-nums">
          {departure ? (
            `${departure.code} · ${formatDay(departure.launchDate)}`
          ) : departuresLoading ? (
            <span className="skeleton inline-block h-2.5 w-32 align-middle" />
          ) : (
            <span className="text-fg-subtle">Not chosen</span>
          )}
        </dd>
        {departure ? (
          <>
            <dt className="label-mono text-fg-subtle">From</dt>
            <dd className="label-mono truncate text-fg-muted">{departure.launchSite}</dd>
          </>
        ) : null}
        <dt className="label-mono text-fg-subtle">Suite</dt>
        <dd className="label-mono text-fg-muted">{suite.name}</dd>
        <dt className="label-mono text-fg-subtle">Experience</dt>
        <dd className="label-mono text-fg-muted">{experience.name}</dd>
      </dl>

      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 border-t border-hairline pt-5">
        <dt className="label-mono text-fg-subtle">
          {tier.name} · {guests} × {quote.nights} nights
        </dt>
        <dd className="label-mono text-right text-fg-muted tabular-nums">{formatPrice(quote.stayUsd)}</dd>
        <dt className="label-mono text-fg-subtle">{suite.name}</dt>
        <dd className="label-mono text-right text-fg-muted tabular-nums">{formatSupplement(quote.suiteUsd)}</dd>
        <dt className="label-mono text-fg-subtle">{experience.name}</dt>
        <dd className="label-mono text-right text-fg-muted tabular-nums">{formatSupplement(quote.experienceUsd)}</dd>
      </dl>

      <div className="flex flex-col gap-2 border-t border-hairline-strong pt-5">
        <Label tone="muted">Estimate</Label>
        <Total quote={quote} className="text-[clamp(2rem,2.6vw,2.75rem)] leading-none font-medium tracking-display" />
        <p className="mt-3 text-sm leading-relaxed text-fg-muted">
          Nothing is charged today. The concierge confirms your flight
          {quote.totalUsd === null ? ", quotes your stay" : ""} and arranges a refundable deposit.
        </p>
      </div>
    </div>
  );
}

/** The total: rolling when it is a figure, "On request" when the tier is quoted by the concierge. */
function Total({ quote, className }: { readonly quote: Quote; readonly className?: string }) {
  return (
    <p className={cn("tabular-nums", className)}>
      {quote.totalUsd === null ? (
        "On request"
      ) : (
        <span aria-hidden className="block">
          <CountTo value={quote.totalUsd} format={formatUsd} />
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {formatPrice(quote.totalUsd)}
      </span>
    </p>
  );
}

/**
 * Phones and tablets: the total in a bar along the bottom of the screen,
 * and the whole summary in a bottom sheet behind it.
 */
export function MobileSummary(props: SummaryProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col">
            <Label>Estimate · {tierOf(props.mission).name}</Label>
            <span aria-hidden className="text-lg font-medium tracking-tight tabular-nums">
              {props.quote.totalUsd === null ? "On request" : (
                <CountTo value={props.quote.totalUsd} format={formatUsd} />
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={cn(
              "label-mono inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-hairline-strong px-4 text-fg",
              "transition-[background-color,scale] duration-500 ease-out-expo hover:bg-surface-2 active:scale-[0.97]",
            )}
          >
            Summary
            <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3.5">
              <path d="m4 10 4-4 4 4" />
            </svg>
          </button>
        </div>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} labelledBy="summary-sheet-title">
        <div className="px-6 pt-20 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          <SummaryCard {...props} titleId="summary-sheet-title" />
        </div>
      </Sheet>
    </div>
  );
}
