"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode, SubmitEvent } from "react";
import { CtaButton } from "@/components/ui/CtaLink";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import { findDeparture, type PartyId, partyOf, quoteMission, seasonOf } from "@/domain/mission";
import { useManifest } from "@/hooks/useManifest";
import { useHydrated } from "@/hooks/useHydrated";
import { ReserveSkeleton } from "./ReserveSkeleton";
import { StepRail } from "./StepRail";
import { CabinStep } from "./steps/CabinStep";
import { ConfirmStep } from "./steps/ConfirmStep";
import { DateStep } from "./steps/DateStep";
import { GuestsStep } from "./steps/GuestsStep";
import { StepLink } from "./StepLink";
import { formatStepIndex, type StepId, stepAt, stepIndex, steps } from "./utils/steps";
import { HeldReservation } from "./success/HeldReservation";
import { Success } from "./success/Success";
import { MobileSummary, SummaryCard } from "./Summary";
import { useHoldSeat } from "./hooks/useHoldSeat";
import { useReservation } from "./hooks/useReservation";
import { useStepEnter } from "./hooks/useStepEnter";

/**
 * The draft lives in sessionStorage, which the server can't see, and with
 * Cache Components this boundary is streamed from the server at request
 * time. So the server and the hydrating render both show the skeleton,
 * and the flow mounts, reading storage, on the render after.
 */
export function ReserveFlow() {
  return useHydrated() ? <Flow /> : <ReserveSkeleton />;
}

/**
 * /reserve: Date → Cabin → Guests → Confirm, against the live API.
 * The rail on the left, the step in the middle, the summary with its live
 * price on the right (a bottom sheet on phones). The URL holds the step
 * and the mission; sessionStorage holds the rest.
 */
function Flow() {
  const params = useSearchParams();
  const manifest = useManifest(true);
  const form = useReservation(manifest);
  const hold = useHoldSeat(form, manifest);
  const panel = useStepEnter<HTMLFormElement>(form.step);

  if (hold.status.kind === "held") return <Success reservation={hold.status.reservation} />;
  const held = params.get("held");
  if (held) return <HeldReservation reference={held} />;

  const { draft, errors, step } = form;
  const current = steps[stepIndex(step)] ?? steps[0];
  const following = stepAt(stepIndex(step) + 1);
  const quote = quoteMission(draft.mission, manifest.rates);
  const departure = findDeparture(manifest.departures, draft.departureId) ?? null;
  const departuresLoading = manifest.departures === null && manifest.status !== "failed";

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Enter in a field moves on a step; only the last step holds the seat.
    if (step === "confirm") hold.submit();
    else form.next();
  };

  // Each step's panel; only the current one is rendered.
  const stepPanels: Readonly<Record<StepId, ReactNode>> = {
    date: (
      <DateStep
        departures={manifest.departures}
        status={manifest.status}
        onRetry={manifest.reload}
        value={draft.departureId}
        onChange={form.chooseDeparture}
        error={errors.departureId}
        unavailable={form.context.unavailable}
        guests={partyOf(draft.mission).guests}
        season={seasonOf(draft.mission)}
        notice={hold.notice}
      />
    ),
    cabin: (
      <CabinStep
        mission={draft.mission}
        rates={manifest.rates}
        ids={manifest.ids}
        errors={errors}
        onChoose={form.chooseSlot}
      />
    ),
    guests: (
      <GuestsStep
        guest={draft.guest}
        party={draft.mission.party}
        errors={errors}
        onGuest={form.setGuest}
        onParty={(party: PartyId) => form.chooseSlot("party", party)}
        onBlur={form.blur}
      />
    ),
    confirm: (
      <ConfirmStep
        mission={draft.mission}
        departure={departure}
        departuresLoading={departuresLoading}
        guest={draft.guest}
        quote={quote}
        status={hold.status}
        onEdit={form.goTo}
        onRetry={() => {
          hold.submit();
        }}
      />
    ),
  };

  const summary = { mission: draft.mission, departure, departuresLoading, quote, live: manifest.live } as const;

  return (
    <>
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-3">
          <div className="flex flex-col gap-10 lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
            <h1 className="label-mono text-fg-muted">Reserve your seat</h1>
            <StepRail current={step} reachable={form.reachable} onSelect={form.goTo} />
          </div>
        </div>

        <form
          ref={panel}
          noValidate
          onSubmit={submit}
          aria-labelledby="step-title"
          className="flex min-w-0 flex-col gap-10 lg:col-span-6 xl:col-span-5"
        >
          <header data-step-enter className="flex flex-col gap-4">
            <Label className="tabular-nums">
              {formatStepIndex(step)} · {current.title}
            </Label>
            <h2
              id="step-title"
              data-step-heading
              tabIndex={-1}
              className="text-display-md font-medium outline-none"
            >
              {current.heading}
            </h2>
          </header>

          <div data-step-enter>{stepPanels[step]}</div>

          <div
            data-step-enter
            className={cn(
              "flex items-center gap-4 border-t border-hairline pt-8",
              step === "date" ? "justify-end" : "justify-between",
            )}
          >
            {step === "date" ? null : (
              <StepLink
                mission={draft.mission}
                step={stepAt(stepIndex(step) - 1).id}
                onNavigate={form.goTo}
                className="label-mono group inline-flex h-12 items-center gap-2 rounded-full px-1 text-fg-muted transition-colors duration-500 hover:text-fg active:text-fg-subtle"
              >
                <span aria-hidden className="transition-transform duration-500 ease-out-expo group-hover:-translate-x-1">
                  ←
                </span>
                Back
              </StepLink>
            )}
            {step === "confirm" ? null : (
              <CtaButton type="submit">Continue to {following.title.toLowerCase()}</CtaButton>
            )}
          </div>
        </form>

        <aside aria-labelledby="summary-title" className="hidden lg:col-span-3 lg:block xl:col-start-10">
          <div className="rounded-md border border-hairline bg-surface p-6 lg:sticky lg:top-[calc(var(--header-h)+3rem)] xl:p-7">
            <SummaryCard {...summary} titleId="summary-title" />
          </div>
        </aside>
      </div>
      <MobileSummary {...summary} />
    </>
  );
}
