"use client";

import { Label, LiveDot } from "@/components/ui/Label";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { formatFixed } from "@/lib/format";
import { formatCountdown, formatLatLon, nextSunrise, stationState } from "./utils/orbit";
import type { View } from "./scene/views";


type PlannerHudProps = {
  /** The 3D scene is running: show the camera switch. Otherwise the static chart's caption. */
  readonly live: boolean;
  readonly view: View;
  readonly onViewChange: (view: View) => void;
};

/**
 * Instruments over the globe, live from the orbit model once a second:
 * altitude, speed, the point below, and the countdown to the station's
 * next sunrise. Before hydration (and on the server) every value is a
 * placeholder of the same width.
 */
export function PlannerHud({ live, view, onViewChange }: PlannerHudProps) {
  const now = useNow()?.getTime() ?? null;
  const station = now === null ? null : stationState(now);
  const sunrise = now === null ? undefined : nextSunrise(now);

  const countdown =
    sunrise === undefined ? "--:--" : sunrise === null ? "Daylight" : formatCountdown(sunrise - (now ?? 0));

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-5">
      <Corners />
      <div className="flex items-start justify-between gap-4">
        <Readout label="Altitude" value={station ? `${formatFixed(station.altitudeKm, 1)} km` : "---.- km"} />
        <Readout
          align="end"
          label="Velocity"
          value={station ? `${formatFixed(station.speedKmS, 2)} km/s` : "-.-- km/s"}
          detail={station ? `Over ${formatLatLon(station.subpoint)}` : undefined}
        />
      </div>

      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label className="inline-flex items-center gap-2">
            <LiveDot />
            Next sunrise in
          </Label>
          <p className="label-mono text-base tracking-[0.08em] text-fg tabular-nums sm:text-lg">
            <span aria-hidden>{countdown}</span>
            <span className="sr-only">
              {sunrise ? `Next sunrise aboard at ${new Date(sunrise).toUTCString()}` : "Next sunrise aboard"}
            </span>
          </p>
          <Label className="hidden xs:block">
            {station ? (station.lit ? "Station in sunlight" : "Station in Earth’s shadow") : "92-minute orbit"}
          </Label>
        </div>

        {live ? (
          <div role="group" aria-label="Camera" className="pointer-events-auto flex gap-1">
            {(["route", "station"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => onViewChange(option)}
                className={cn(
                  "label-mono h-8 cursor-pointer rounded-full border px-3 transition-[background-color,color,border-color,transform] duration-500 ease-out-expo active:scale-[0.96]",
                  view === option
                    ? "border-fg bg-fg text-bg"
                    : "border-hairline-strong text-fg-muted hover:border-fg-subtle hover:text-fg",
                )}
              >
                {option === "route" ? "Route" : "Station"}
              </button>
            ))}
          </div>
        ) : (
          <Label className="max-w-[11rem] text-right">Orbit at first launch · 21 Mar 2031</Label>
        )}
      </div>
    </div>
  );
}

function Readout({
  label,
  value,
  detail,
  align = "start",
}: {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
  readonly align?: "start" | "end";
}) {
  return (
    <dl className={cn("flex flex-col gap-1", align === "end" && "items-end text-right")}>
      <dt>
        <Label>{label}</Label>
      </dt>
      <dd className="label-mono text-fg tabular-nums">{value}</dd>
      {detail ? <dd className="label-mono hidden text-fg-subtle tabular-nums sm:block">{detail}</dd> : null}
    </dl>
  );
}

/** Hairline brackets in the four corners: the frame of an instrument, not a box. */
function Corners() {
  const corner = "absolute size-3 border-hairline-strong";
  return (
    <div aria-hidden className="absolute inset-0">
      <span className={cn(corner, "top-0 left-0 border-t border-l")} />
      <span className={cn(corner, "top-0 right-0 border-t border-r")} />
      <span className={cn(corner, "bottom-0 left-0 border-b border-l")} />
      <span className={cn(corner, "right-0 bottom-0 border-r border-b")} />
    </div>
  );
}
