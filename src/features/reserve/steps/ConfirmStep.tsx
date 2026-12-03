"use client";

import type { ReactNode } from "react";
import type { Departure } from "@/contracts";
import { CtaButton } from "@/components/ui/CtaLink";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import { capitalize, formatCalendarDate, formatFullDay, formatGuests, formatPrice } from "@/lib/format";
import { formatUtcTime } from "@/lib/time";
import { experienceOf, type Mission, partyOf, type Quote, suiteOf, tierOf } from "@/domain/mission";
import { findCountry } from "../countries";
import { type GuestDetails, fullPhone } from "../form";
import { StepLink } from "../StepLink";
import { formatStepIndex, type StepId, steps } from "../steps";
import type { HoldStatus } from "../useHoldSeat";

type ConfirmStepProps = {
  readonly mission: Mission;
  readonly departure: Departure | null;
  readonly departuresLoading: boolean;
  readonly guest: GuestDetails;
  readonly quote: Quote;
  readonly status: HoldStatus;
  readonly onEdit: (step: StepId) => void;
  readonly onRetry: () => void;
};

/**
 * Step 4: everything once more, grouped by the step it came from, each
 * with an Edit link back to it. Then the hold. If the request fails for
 * a reason that isn't the visitor's (offline, rate limited, a server
 * error) the panel says so and offers a retry with the same key, so it
 * can never book twice.
 */
export function ConfirmStep({
  mission,
  departure,
  departuresLoading,
  guest,
  quote,
  status,
  onEdit,
  onRetry,
}: ConfirmStepProps) {
  const tier = tierOf(mission);
  const { guests } = partyOf(mission);
  const sending = status.kind === "sending";

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col">
        <Review step="date" mission={mission} onEdit={onEdit}>
          {departure ? (
            <>
              <Row term="Flight" value={`${departure.code} · ${formatFullDay(departure.launchDate)}`} />
              <Row term="Launch" value={`${formatUtcTime(new Date(departure.launchDate))} UTC · ${departure.launchSite}`} />
              <Row term="Return" value={formatFullDay(departure.returnDate)} />
            </>
          ) : departuresLoading ? (
            <Row term="Flight" value={<span className="skeleton inline-block h-3 w-40 align-middle" />} />
          ) : (
            <Row term="Flight" value="Choose a date" />
          )}
        </Review>
        <Review step="cabin" mission={mission} onEdit={onEdit}>
          <Row term="Mission" value={`${tier.name} · ${tier.nights} nights`} />
          <Row term="Suite" value={suiteOf(mission).name} />
          <Row term="Experience" value={experienceOf(mission).name} />
        </Review>
        <Review step="guests" mission={mission} onEdit={onEdit}>
          <Row term="Guests" value={capitalize(formatGuests(guests))} />
          <Row term="Lead guest" value={guest.fullName} />
          <Row term="Email" value={guest.email} />
          <Row term="Phone" value={fullPhone(guest).replace(/^(\+\d{1,3}?)(\d{3,4})(\d+)$/, "$1 $2 $3")} />
          <Row
            term="Born"
            value={guest.dateOfBirth ? formatCalendarDate(guest.dateOfBirth) : ""}
          />
          <Row term="Nationality" value={findCountry(guest.nationality)?.name ?? guest.nationality} />
          <Row term="Declarations" value="Medical · Terms of carriage" />
          {guest.requests.trim() ? <Row term="Requests" value={guest.requests.trim()} /> : null}
        </Review>
      </div>

      <div className="flex flex-col gap-6 border-t border-hairline-strong pt-8">
        <div className="flex items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <Label tone="muted">Estimate</Label>
            <p className="text-display-md font-medium tabular-nums">{formatPrice(quote.totalUsd)}</p>
          </div>
          <Label className="pb-2 text-right">Nothing is charged today</Label>
        </div>

        {status.kind === "failed" ? (
          <div role="alert" className="flex flex-col items-start gap-4 border-l border-accent bg-surface py-5 pr-5 pl-6">
            <Label tone="accent">Not sent</Label>
            <p className="max-w-prose leading-relaxed text-fg-muted">
              <span className="text-fg">{status.message}</span> Everything you entered is kept, and trying again
              can&apos;t book twice.
            </p>
            <CtaButton variant="ghost" size="sm" onClick={onRetry}>
              Try again
            </CtaButton>
          </div>
        ) : null}

        <div className="flex flex-col gap-3">
          <CtaButton
            type="submit"
            aria-disabled={sending || undefined}
            aria-describedby="hold-note"
            className={cn("self-start", sending && "cursor-progress")}
          >
            <span className="relative inline-flex items-center gap-3">
              {sending ? "Holding your seat" : "Hold my seat"}
              {sending ? <Ellipsis /> : null}
            </span>
          </CtaButton>
          {/* The request's progress: a segment running along a hairline while it is in flight. */}
          <span aria-hidden className={cn("relative block h-px w-full max-w-sm overflow-hidden bg-hairline", !sending && "invisible")}>
            <span className="absolute inset-y-0 left-0 w-2/5 bg-accent motion-safe:animate-[progress-run_1.4s_var(--ease-out-quart)_infinite]" />
          </span>
          <p id="hold-note" className="label-mono text-fg-subtle">
            The concierge confirms your flight and arranges a refundable deposit.
          </p>
          <span role="status" className="sr-only">
            {sending ? "Holding your seat…" : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

function Ellipsis() {
  return (
    <span aria-hidden className="inline-flex gap-0.5">
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="size-1 rounded-full bg-current motion-safe:animate-pulse"
          style={{ animationDelay: `${dot * 180}ms` }}
        />
      ))}
    </span>
  );
}

type ReviewProps = {
  readonly step: StepId;
  readonly mission: Mission;
  readonly onEdit: (step: StepId) => void;
  readonly children: ReactNode;
};

/** One step's answers, with an Edit link that is a real link (so it opens in a new tab too). */
function Review({ step, mission, onEdit, children }: ReviewProps) {
  const title = steps.find((candidate) => candidate.id === step)?.title ?? step;
  return (
    <section aria-labelledby={`review-${step}`} className="grid gap-x-8 gap-y-4 border-t border-hairline py-7 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <div className="flex items-baseline justify-between gap-4 sm:flex-col sm:justify-start sm:gap-2">
        <h3 id={`review-${step}`} className="flex items-baseline gap-3">
          <span className="label-mono text-fg-subtle tabular-nums">{formatStepIndex(step)}</span>
          <span className="font-serif text-2xl italic">{title}</span>
        </h3>
        <StepLink
          mission={mission}
          step={step}
          onNavigate={onEdit}
          className="label-mono rounded-xs text-fg-muted underline decoration-hairline-strong underline-offset-4 transition-colors duration-500 hover:text-fg hover:decoration-fg active:text-fg-subtle"
        >
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </StepLink>
      </div>
      <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-6 gap-y-2.5">{children}</dl>
    </section>
  );
}

function Row({ term, value }: { readonly term: string; readonly value: ReactNode }) {
  return (
    <>
      <dt className="label-mono pt-1 text-fg-subtle">{term}</dt>
      <dd className="min-w-0 break-words text-[0.9375rem] text-fg">{value}</dd>
    </>
  );
}
