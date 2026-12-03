import { CtaLink } from "@/components/ui/CtaLink"
import { IndexLabel, Label, LiveDot } from "@/components/ui/Label"
import { cn } from "@/lib/cn"
import { formatUsdCompact } from "@/lib/format"
import type { MissionOffer } from "./data"

type MissionCardProps = {
  readonly mission: MissionOffer
  readonly index: number
}

/**
 * One mission: index, name, what's included, the price per guest and a
 * Reserve link that opens /reserve on this tier. The border catches the
 * pointer light (`.pointer-light`); the most requested card sits a shade
 * lighter and carries the one accent CTA.
 */
export function MissionCard({ mission, index }: MissionCardProps) {
  const { id, name, summary, features, mostRequested, figures } = mission
  const titleId = `mission-${id}`

  return (
    <article
      aria-labelledby={titleId}
      data-reveal
      className={cn(
        "pointer-light flex flex-col rounded-md border border-hairline p-6 md:p-8",
        mostRequested ? "bg-surface-2" : "bg-surface",
      )}
    >
      <div className="flex min-h-5 items-center justify-between gap-4">
        <IndexLabel index={index + 1} />
        {mostRequested ? (
          <Label tone="muted" className="inline-flex items-center gap-2">
            <LiveDot />
            Most requested
          </Label>
        ) : null}
      </div>

      <h3 id={titleId} className="mt-14 text-display-md font-medium md:mt-20">
        {name}
      </h3>
      <p className="mt-3 max-w-[30ch] leading-relaxed text-fg-muted lg:min-h-[2lh]">{summary}</p>

      <ul className="mt-10 border-t border-hairline">
        <li className="flex items-baseline gap-3 border-b border-hairline py-3">
          <span aria-hidden className="label-mono text-accent">
            ◆
          </span>
          <span className="label-mono text-fg">{figures.nights} nights aboard</span>
        </li>
        {features.map((feature) => (
          <li key={feature} className="flex items-baseline gap-3 border-b border-hairline py-3 text-[0.9375rem] text-fg-muted">
            <span aria-hidden className="label-mono text-fg-subtle">
              +
            </span>
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-6 pt-12">
        <p className="flex flex-col gap-2">
          <Label tone="muted">{figures.priceFromUsd === null ? "Price" : "From · per guest"}</Label>
          <span className="text-[clamp(2rem,3.2vw,3.25rem)] leading-none font-medium tracking-display tabular-nums">
            {figures.priceFromUsd === null ? "On request" : formatUsdCompact(figures.priceFromUsd)}
          </span>
        </p>
        <CtaLink href={`/reserve?tier=${id}`} variant={mostRequested ? "accent" : "ghost"} className="self-start">
          Reserve {name}
        </CtaLink>
      </div>
    </article>
  )
}
