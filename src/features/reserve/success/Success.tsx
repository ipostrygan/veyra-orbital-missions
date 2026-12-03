"use client";

import { useEffect, useRef, useState } from "react";
import type { Reservation } from "@/contracts";
import { CtaButton, CtaLink } from "@/components/ui/CtaLink";
import { Label, LiveDot } from "@/components/ui/Label";
import { MaskText } from "@/components/ui/MaskText";
import { formatDay, formatGuests, formatUsd } from "@/lib/format";
import { downloadCalendar } from "../utils/ics";
import { SuccessPlanet } from "./SuccessPlanet";

/**
 * The seat is held: the planet rises again with the station's orange dot,
 * the reference to keep, an .ics for the calendar and the way home. Focus
 * moves to the heading so screen readers announce the outcome.
 */
export function Success({ reservation }: { readonly reservation: Reservation }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reservation.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard refused: the reference is on screen to copy by hand.
    }
  };

  const { departure, cabin, tier, guests } = reservation;
  const rows = [
    { term: "Flight", value: `${departure.code} · ${formatDay(departure.launchDate)}` },
    { term: "From", value: departure.launchSite },
    { term: "Mission", value: `${tier.name} · ${tier.nights} nights` },
    { term: "Suite", value: `${cabin.name} · ${formatGuests(guests)}` },
    { term: "Stay", value: reservation.totalPriceUsd === null ? "Quoted by the concierge" : formatUsd(reservation.totalPriceUsd) },
  ];

  return (
    // Not positioned: the planet anchors to <main>, the full page, and the padding below keeps the
    // text clear of its horizon (the bottom 15% of a screen) on every size.
    <section
      aria-labelledby="held-title"
      className="flex flex-col pb-[10svh]"
    >
      <SuccessPlanet />
      <div className="flex flex-col gap-10 md:gap-14">
        <Label tone="muted" className="inline-flex items-center gap-2">
          <LiveDot /> {reservation.status === "confirmed" ? "Confirmed" : "On the manifest · pending confirmation"}
        </Label>

        <div ref={heading} tabIndex={-1} className="outline-none">
          <MaskText as="h1" id="held-title" trigger="mount" lines={["Your seat", "is held."]} className="text-display-lg font-medium" />
        </div>

        <div className="grid gap-10 md:grid-cols-12 md:gap-x-10">
          <div className="flex flex-col gap-3 md:col-span-5">
            <Label>Reference</Label>
            <div className="flex flex-wrap items-center gap-4">
              <p className="font-mono text-[clamp(1.75rem,3.4vw,3rem)] leading-none tracking-[0.08em] tabular-nums">
                {reservation.reference}
              </p>
              <button
                type="button"
                onClick={copy}
                className="label-mono cursor-pointer rounded-full border border-hairline-strong px-3 py-1.5 text-fg-muted transition-[background-color,color,scale] duration-500 ease-out-expo hover:bg-surface-2 hover:text-fg active:scale-95"
              >
                <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <p className="mt-4 max-w-[46ch] leading-relaxed text-fg-muted">
              We have written to {reservation.leadGuest.emailMasked}. Keep the reference: it is all you need to look
              the reservation up, here or with the concierge.
            </p>
          </div>

          <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-6 gap-y-3 self-start border-t border-hairline pt-5 md:col-span-5 md:col-start-8">
            {rows.map((row) => (
              <div key={row.term} className="contents">
                <dt className="label-mono text-fg-subtle">{row.term}</dt>
                <dd className="label-mono text-fg tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CtaLink href="/">Back to Earth</CtaLink>
          <CtaButton variant="ghost" onClick={() => downloadCalendar(reservation)}>
            Add to calendar
            <span className="label-mono ml-2 text-fg-subtle">.ics</span>
          </CtaButton>
        </div>
      </div>
    </section>
  );
}
