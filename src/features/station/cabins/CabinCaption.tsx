import { Label, LiveDot } from "@/components/ui/Label"
import { cn } from "@/lib/cn"
import { formatArea, formatCount } from "@/lib/format"
import { type Cabin, viewLabels } from "./data"

type CabinCaptionProps = {
  readonly cabin: Cabin
  readonly index: number
  readonly total: number
  /** The figures came from the API rather than the seeded copy. */
  readonly live: boolean
  readonly onExplore: () => void
  readonly className?: string
}

const pad = (value: number) => String(value).padStart(2, "0")

/** Name, mono figures and the "Explore the suite" link that opens the cabin's sheet. */
export function CabinCaption({ cabin, index, total, live, onExplore, className }: CabinCaptionProps) {
  const { specs } = cabin
  const figures = [
    { term: "Area", value: formatArea(specs.sizeM2) },
    { term: "View", value: viewLabels[specs.view] },
    { term: "Sleeps", value: formatCount(specs.maxGuests, "guest", "guests") },
  ]

  return (
    <div data-cabin-part="caption" className={cn("flex flex-col gap-4 md:gap-6", className)}>
      <div className="flex items-center justify-between gap-4">
        <Label className="tabular-nums">
          {pad(index + 1)} / {pad(total)}
        </Label>
        {live ? (
          <Label tone="muted" className="inline-flex items-center gap-2">
            <LiveDot />
            Manifest
          </Label>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 md:gap-3">
        <h3 className="text-[clamp(1.5rem,2.3vw,2.75rem)] leading-none font-medium tracking-[-0.03em]">
          {specs.name}
        </h3>
        <p className="hidden max-w-[34ch] text-sm leading-relaxed text-fg-muted sm:block">{cabin.summary}</p>
      </div>

      <dl className="grid grid-cols-3 gap-3 border-t border-hairline pt-3 md:pt-4">
        {figures.map((figure) => (
          <div key={figure.term} className="flex flex-col gap-1">
            <dt>
              <Label>{figure.term}</Label>
            </dt>
            <dd className="label-mono text-fg tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onExplore}
        className="group inline-flex items-center gap-3 self-start rounded-full text-sm font-medium outline-offset-4"
      >
        <span className="relative">
          Explore the suite
          <span
            aria-hidden
            className="absolute inset-x-0 -bottom-1 h-px origin-left bg-fg/40 transition-[scale,background-color] duration-700 ease-out-expo group-hover:bg-accent group-active:scale-x-50"
          />
        </span>
        <span
          aria-hidden
          className="grid size-7 place-items-center rounded-sm border border-hairline-strong transition-[background-color,border-color,color,scale] duration-500 ease-out-expo group-hover:border-accent group-hover:bg-accent group-hover:text-bg group-active:scale-90"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </span>
        <span className="sr-only">: {specs.name}</span>
      </button>
    </div>
  )
}
