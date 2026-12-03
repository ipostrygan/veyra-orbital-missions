import Image from "next/image";
import { Label } from "@/components/ui/Label";
import { SplitWords } from "@/components/ui/SplitWords";
import { cn } from "@/lib/cn";
import type { Chapter } from "./chapters";
import { formatTelemetry, telemetryAt } from "./utils/telemetry";

type JourneyChapterProps = {
  readonly chapter: Chapter;
  readonly index: number;
  /** Where this chapter rests on the timeline, for its static telemetry. */
  readonly restsAt: number;
};

/**
 * One chapter: its photograph, and its title and quote set inside the
 * sphere's footprint. With motion the four are stacked in one pinned
 * viewport and the timeline passes between them; later chapters start
 * hidden in CSS so nothing flashes before it takes over. With reduced
 * motion they follow one another as full-height panels.
 */
export function JourneyChapter({ chapter, index, restsAt }: JourneyChapterProps) {
  const later = index > 0;
  const hiddenUntilTimeline = later && "motion-safe:opacity-0";
  const readout = formatTelemetry(telemetryAt(restsAt));

  return (
    <li
      data-chapter={index}
      aria-labelledby={`journey-${chapter.id}`}
      className="relative flex min-h-svh items-center justify-center motion-safe:absolute motion-safe:inset-0"
    >
      <div data-journey="photo" className={cn("absolute inset-0 overflow-clip", hiddenUntilTimeline)}>
        <Image
          src={chapter.photo}
          alt=""
          fill
          sizes="100vw"
          placeholder="blur"
          className="object-cover opacity-55 will-change-transform"
          style={{ objectPosition: chapter.focus }}
        />
      </div>

      {/* The sphere's footprint: the copy is laid out to sit inside it. */}
      <div
        className={cn(
          "relative z-20 flex aspect-square w-(--sphere) flex-col items-center justify-center text-center",
          "motion-reduce:rounded-full motion-reduce:border motion-reduce:border-hairline-strong motion-reduce:bg-bg/55",
        )}
      >
        <div className="flex max-w-[74%] flex-col items-center gap-[calc(var(--sphere)*0.04)]">
          <span data-journey="mark" className={cn("block", hiddenUntilTimeline)}>
            <Label tone="muted" className="tabular-nums">
              {chapter.mark}
            </Label>
          </span>
          <h3 id={`journey-${chapter.id}`} className="mask-line text-(length:--journey-title) leading-[0.95]">
            <span data-journey="title" className={cn("block font-serif italic", hiddenUntilTimeline)}>
              {chapter.title}
            </span>
          </h3>
          <p
            data-journey="quote"
            className={cn("font-serif text-(length:--journey-quote) leading-snug text-balance", hiddenUntilTimeline)}
          >
            <SplitWords text={chapter.quote} />
          </p>
        </div>
      </div>

      {/* Shown with reduced motion; with motion the shared readout animates instead. */}
      <dl className="absolute inset-x-0 bottom-0 z-20 container-page flex gap-8 pb-8 motion-safe:sr-only">
        <div className="flex gap-2">
          <dt><Label>Alt</Label></dt>
          <dd><Label tone="muted" className="tabular-nums">{readout.altitude}</Label></dd>
        </div>
        <div className="flex gap-2">
          <dt><Label>Vel</Label></dt>
          <dd><Label tone="muted" className="tabular-nums">{readout.velocity}</Label></dd>
        </div>
        <div className="flex gap-2">
          <dt className="sr-only">Mission day</dt>
          <dd><Label tone="muted" className="tabular-nums">{readout.day}</Label></dd>
        </div>
      </dl>

      <span
        data-journey="credit"
        className={cn(
          // Under the section label on phones, opposite it from 640px.
          "absolute top-[calc(var(--header-h)+3.25rem)] left-(--gutter) z-20",
          "sm:top-[calc(var(--header-h)+1.5rem)] sm:right-(--gutter) sm:left-auto",
          hiddenUntilTimeline,
        )}
      >
        <Label>Photo · {chapter.credit}</Label>
      </span>
    </li>
  );
}
