"use client";

import type { Departure } from "@/contracts";
import { CtaButton } from "@/components/ui/CtaLink";
import { Label, LiveDot } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import { formatDay, formatShortDay, formatWeekday } from "@/lib/format";
import { formatUtcTime } from "@/lib/time";
import { canBoard, findDeparture, type Season, seasonOfLaunch } from "@/domain/mission";
import type { ManifestStatus } from "@/domain/useManifest";
import { FieldMessages } from "../Field";
import { fieldId } from "../utils/form";
import type { SoldOutNotice } from "../utils/holdOutcome";

type DateStepProps = {
  readonly departures: readonly Departure[] | null;
  readonly status: ManifestStatus;
  readonly onRetry: () => void;
  readonly value: string | null;
  readonly onChange: (id: string) => void;
  readonly error?: string;
  /** Flights the API refused while booking, with the reason. */
  readonly unavailable: Readonly<Record<string, string>>;
  readonly guests: number;
  /** The season the visitor planned, listed first. */
  readonly season: Season;
  readonly notice: SoldOutNotice | null;
};

type Group = { readonly id: string; readonly label: string; readonly departures: readonly Departure[] };

/**
 * Flights by launch window: the planned window first, then the rest in
 * date order. Flights outside every window are grouped by year.
 */
function groupBySeason(departures: readonly Departure[], planned: Season): Group[] {
  const groups = new Map<string, { label: string; departures: Departure[] }>();
  for (const departure of departures) {
    const season = seasonOfLaunch(departure.launchDate);
    const year = new Date(departure.launchDate).getUTCFullYear();
    const id = season?.id ?? `other-${year}`;
    const group = groups.get(id) ?? { label: season?.window ?? `Other dates · ${year}`, departures: [] };
    group.departures.push(departure);
    groups.set(id, group);
  }
  const first = (group: Group) => Date.parse(group.departures[0]?.launchDate ?? "");
  return [...groups.entries()]
    .map(([id, group]) => ({
      id,
      label: group.label,
      departures: [...group.departures].sort((a, b) => Date.parse(a.launchDate) - Date.parse(b.launchDate)),
    }))
    .sort((a, b) => (a.id === planned.id ? -1 : b.id === planned.id ? 1 : first(a) - first(b)));
}

/**
 * Step 1: every upcoming flight as a row of a radio group, with its launch
 * day, code, pad and a bar of the seats still open. Full and closed
 * flights stay listed but can't be chosen. Seats come only from the API:
 * while they load the rows are skeletons, and if the request fails there
 * is a retry, never a guess.
 */
export function DateStep({
  departures,
  status,
  onRetry,
  value,
  onChange,
  error,
  unavailable,
  guests,
  season,
  notice,
}: DateStepProps) {
  const groups = departures ? groupBySeason(departures, season) : [];
  // A row can be chosen while it has any seat at all; whether it fits the party is checked on Continue.
  const bookable = (departure: Departure) => canBoard(departure) && !unavailable[departure.id];
  // The control that takes focus for an error: the chosen row, or the first that can be chosen.
  const chosen = findDeparture(departures, value);
  const focusId = (chosen && bookable(chosen) ? chosen : departures?.find(bookable))?.id;

  return (
    <div className="flex flex-col gap-8">
      {notice ? (
        <div role="alert" className="flex gap-4 border-l border-accent bg-surface py-4 pr-4 pl-5">
          <LiveDot className="mt-1.5" />
          <p className="text-[0.9375rem] leading-relaxed text-fg-muted">
            <span className="text-fg">{notice.headline}</span> {notice.detail ? `${notice.detail} ` : ""}Choose
            another date; everything else you entered is kept.
          </p>
        </div>
      ) : null}

      {departures === null && status === "failed" ? (
        <div className="flex flex-col items-start gap-5 border-y border-hairline py-10">
          <Label tone="accent">Manifest offline</Label>
          <p className="max-w-prose text-lg text-fg-muted">
            We couldn&apos;t load live seats. Your details are safe here; try again in a moment.
          </p>
          <CtaButton variant="ghost" size="sm" onClick={onRetry}>
            Try again
          </CtaButton>
        </div>
      ) : departures === null ? (
        <DepartureSkeleton />
      ) : (
        <fieldset aria-describedby={error ? `${fieldId("departureId")}-error` : undefined} className="flex flex-col gap-10">
          <legend className="sr-only">Departure</legend>
          {status === "failed" ? (
            <p className="label-mono flex items-center gap-3 text-fg-subtle">
              Seats as of the last check.
              <button type="button" onClick={onRetry} className="cursor-pointer text-fg-muted underline-offset-4 hover:text-fg hover:underline">
                Refresh
              </button>
            </p>
          ) : null}
          {groups.map((group) => (
            <div key={group.id} className="flex flex-col">
              <div className="flex items-baseline justify-between gap-4 pb-3">
                <Label tone="muted">{group.label}</Label>
                {group.id === season.id ? <Label>As planned</Label> : null}
              </div>
              <ul className="flex flex-col border-t border-hairline">
                {group.departures.map((departure) => (
                  <DepartureRow
                    key={departure.id}
                    departure={departure}
                    checked={value === departure.id}
                    disabled={!bookable(departure)}
                    refused={unavailable[departure.id]}
                    guests={guests}
                    controlId={departure.id === focusId ? fieldId("departureId") : undefined}
                    invalid={Boolean(error) && value === departure.id}
                    onChange={onChange}
                  />
                ))}
              </ul>
            </div>
          ))}
        </fieldset>
      )}
      <FieldMessages id={fieldId("departureId")} error={error} />
    </div>
  );
}

type DepartureRowProps = {
  readonly departure: Departure;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly refused?: string;
  readonly guests: number;
  readonly controlId?: string;
  readonly invalid: boolean;
  readonly onChange: (id: string) => void;
};

function DepartureRow({ departure, checked, disabled, refused, guests, controlId, invalid, onChange }: DepartureRowProps) {
  const { seatsRemaining: left, totalSeats: total } = departure;
  const soldOut = departure.status === "sold_out" || left === 0;
  const closed = departure.status === "closed";
  const share = disabled ? 0 : left / total;
  const low = !disabled && left <= 2;
  const tooFew = !disabled && left < guests;
  const launch = new Date(departure.launchDate);

  const seats = refused
    ? "Just sold out"
    : closed
      ? "Closed"
      : soldOut
        ? "Sold out"
        : `${left} of ${total} left`;

  return (
    <li className="border-b border-hairline">
      <label
        className={cn(
          "group relative grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-1 py-5 sm:grid-cols-[1.25rem_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem] sm:gap-x-6",
          "transition-[background-color,color] duration-500 ease-out-expo",
          disabled
            ? "cursor-not-allowed text-fg-subtle"
            : "cursor-pointer text-fg-muted hover:bg-surface hover:text-fg has-[:checked]:bg-surface has-[:checked]:text-fg",
        )}
      >
        {/* The lit edge of the chosen row. */}
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 left-0 w-px origin-top bg-accent transition-[scale] duration-700 ease-out-expo",
            checked ? "scale-y-100" : "scale-y-0",
          )}
        />
        <input
          type="radio"
          name="departure"
          id={controlId}
          value={departure.id}
          checked={checked}
          disabled={disabled}
          onChange={() => onChange(departure.id)}
          aria-describedby={`${departure.id}-seats`}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "grid size-4 place-items-center rounded-full border transition-colors duration-500",
            checked || invalid ? "border-accent" : "border-hairline-strong group-hover:border-fg-subtle",
            disabled && "border-hairline",
            "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent",
          )}
        >
          <span
            className={cn(
              "size-2 rounded-full bg-accent transition-[scale] duration-500 ease-out-expo",
              checked ? "scale-100" : "scale-0",
            )}
          />
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span className={cn("text-xl tracking-tight tabular-nums", disabled && "line-through decoration-hairline-strong")}>
            {formatDay(launch)}
          </span>
          <span className="label-mono text-fg-subtle tabular-nums">
            {formatWeekday(launch)} · {formatUtcTime(launch)} UTC · back {formatShortDay(departure.returnDate)}
          </span>
        </span>

        <span className="col-start-2 row-start-2 flex min-w-0 flex-col gap-1 sm:col-start-auto sm:row-start-auto">
          <span className="label-mono text-fg tabular-nums">{departure.code}</span>
          <span className="label-mono text-fg-subtle">{departure.launchSite}</span>
        </span>

        <span className="row-span-2 flex flex-col items-end gap-2 sm:row-span-1 sm:items-stretch">
          <span
            id={`${departure.id}-seats`}
            className={cn(
              "label-mono whitespace-nowrap tabular-nums sm:text-right",
              refused || low ? "text-accent" : disabled ? "text-fg-subtle" : "text-fg-muted",
            )}
          >
            {seats}
          </span>
          {/* Seats still open, as a share of the flight. */}
          <span aria-hidden className="relative block h-0.5 w-20 overflow-hidden rounded-full bg-hairline sm:w-full">
            <span
              className={cn(
                "absolute inset-y-0 left-0 rounded-full transition-[width] duration-1000 ease-out-expo",
                low ? "bg-accent" : "bg-fg-muted",
              )}
              style={{ width: `${share * 100}%` }}
            />
          </span>
          {tooFew ? <span className="label-mono whitespace-nowrap text-fg-subtle">For one guest</span> : null}
        </span>
      </label>
    </li>
  );
}

/** Rows the shape of the real ones while seats load. */
function DepartureSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col">
      <span className="sr-only" role="status">
        Loading live departures
      </span>
      <span aria-hidden className="mb-3 block h-3 w-28 rounded-xs bg-surface-2" />
      <ul aria-hidden className="flex flex-col border-t border-hairline">
        {Array.from({ length: 6 }, (_, index) => (
          <li
            key={index}
            className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-4 border-b border-hairline px-1 py-5 sm:grid-cols-[1.25rem_minmax(0,1.3fr)_minmax(0,1fr)_8.5rem] sm:gap-x-6"
          >
            <span className="size-4 rounded-full border border-hairline" />
            <span className="flex flex-col gap-2">
              <span className="skeleton h-5 w-36" style={{ animationDelay: `${index * 90}ms` }} />
              <span className="skeleton h-2.5 w-44" style={{ animationDelay: `${index * 90}ms` }} />
            </span>
            <span className="hidden flex-col gap-2 sm:flex">
              <span className="skeleton h-2.5 w-14" style={{ animationDelay: `${index * 90}ms` }} />
              <span className="skeleton h-2.5 w-28" style={{ animationDelay: `${index * 90}ms` }} />
            </span>
            <span className="flex flex-col items-end gap-2 sm:items-stretch">
              <span className="skeleton h-2.5 w-20 self-end" style={{ animationDelay: `${index * 90}ms` }} />
              <span className="skeleton h-0.5 w-20 sm:w-full" style={{ animationDelay: `${index * 90}ms` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
