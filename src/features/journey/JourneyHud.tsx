import { Label, LiveDot } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import { chapters } from "./chapters";
import { formatTelemetry, telemetryAt } from "./utils/telemetry";

const pad = (value: number) => String(value).padStart(2, "0");
const start = formatTelemetry(telemetryAt(0));

const readouts = [
  { key: "altitude", label: "Alt", value: start.altitude },
  { key: "velocity", label: "Vel", value: start.velocity },
  { key: "day", label: "Met", value: start.day },
] as const;

/**
 * The instrument strip along the bottom of the pinned journey: chapter
 * index, live telemetry and the progress bar. Its values are written by the
 * scroll timeline, so it is decorative to assistive tech; each chapter
 * carries the same figures as text. Motion only.
 */
export function JourneyHud() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 motion-reduce:hidden">
      {/* Fades the rings out under the instruments. */}
      <div className="absolute inset-x-0 bottom-0 h-[32%] bg-linear-to-t from-bg/90 via-bg/50 to-transparent" />
      <div className="relative container-page flex h-full flex-col justify-end gap-5 pb-6 md:gap-6 md:pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <p className="label-mono flex items-center gap-2 text-fg tabular-nums">
            <span className="inline-flex h-[1.4em] flex-col overflow-clip">
              <span data-journey="index" className="flex flex-col">
                {chapters.map((chapter, index) => (
                  <span key={chapter.id} className="h-[1.4em]">
                    {pad(index + 1)}
                  </span>
                ))}
              </span>
            </span>
            <span className="text-fg-subtle">/ {pad(chapters.length)}</span>
          </p>

          <dl className="grid grid-cols-[auto_auto_auto] gap-x-6 md:gap-x-10">
            {readouts.map((readout, index) => (
              <div key={readout.key} className="flex flex-col gap-1">
                <dt className="flex items-center gap-2">
                  {index === 0 ? <LiveDot /> : null}
                  <Label>{readout.label}</Label>
                </dt>
                <dd data-telemetry={readout.key} className="label-mono text-fg tabular-nums">
                  {readout.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col gap-3">
          <div className="relative h-px bg-hairline-strong">
            {/* An inline transform, not Tailwind's scale-x (the CSS `scale` property would compound with GSAP's). */}
            <div
              data-journey="progress"
              className="absolute inset-0 origin-left bg-fg"
              style={{ transform: "scaleX(0)" }}
            />
            <span
              data-journey="head"
              className="absolute top-1/2 left-0 size-1.5 -translate-1/2 rounded-full bg-accent shadow-launch"
            />
          </div>
          <ol className="grid grid-cols-4">
            {chapters.map((chapter, index) => (
              <li
                key={chapter.id}
                data-journey="step"
                className={cn("label-mono text-fg", index > 0 && "opacity-40")}
              >
                <span className="hidden sm:inline text-fg-subtle">{pad(index + 1)} </span>
                {chapter.title}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
